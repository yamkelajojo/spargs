#!/usr/bin/env python3
"""
Build the banner cutout library from the real catalogue photos.

- Reads active products straight from backend/database/database.sqlite.
- Photos that already carry transparency are trimmed and converted to WebP.
- Opaque studio shots (the Nxiba clothing JPGs and a handful of studio
  product shots) get a background removed with rembg; if that model is not
  available we fall back to a border-connected matte so the build still runs.
- Writes WebP cutouts under frontend/public/cutouts/ and one manifest at
  frontend/src/components/banner-engine/cutouts.json keyed by product id.
  Prices are deliberately NOT stored here - the app reads live prices.
"""
from __future__ import annotations

import json
import os
import sqlite3
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

try:  # optional, only needed for .avif catalogue images
    import pillow_avif  # noqa: F401
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
OUT_ROOT = ROOT / "frontend" / "public" / "cutouts"
MANIFEST = ROOT / "frontend" / "src" / "components" / "banner-engine" / "cutouts.json"
DB = BACKEND / "database" / "database.sqlite"
PUBLIC = BACKEND / "public"

MAX_SIDE = 620

# Relative physical size hints (used only for cluster scale weighting).
SIZE_BY_CATEGORY = {
    "beverages": 26, "snacks-treats": 24, "dairy-eggs": 27, "bakery": 24,
    "fruits-vegetables": 23, "meat-poultry": 27, "pantry-staples": 27,
    "frozen-foods": 27, "household": 33, "health-beauty": 23,
    "baby-toddler": 25, "pet-supplies": 31, "ready-meals-deli": 25,
    "stationery-school": 26, "nxiba-tops": 54, "nxiba-bottoms": 58,
    "nxiba-footwear": 24, "nxiba-accessories": 28, "oils-tinctures": 22,
}


def load_products():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    rows = con.execute(
        """
        SELECT p.id, p.name, p.slug, p.image, p.category_id, p.department,
               p.age_restricted, c.slug AS category_slug
        FROM products p LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = 1 AND p.deleted_at IS NULL
        ORDER BY p.id
        """
    ).fetchall()
    con.close()
    return [dict(r) for r in rows]


def fallback_matte(im: Image.Image) -> Image.Image:
    """Border-connected flood matte for plain studio backgrounds.

    Only used when rembg cannot load. Samples the four corners, clears pixels
    close to that colour that connect to the image border, then softens the
    matte edge by a pixel.
    """
    im = im.convert("RGB")
    w, h = im.size
    arr = np.asarray(im).astype(np.float32)
    corners = np.array([arr[0, 0], arr[0, w - 1], arr[h - 1, 0], arr[h - 1, w - 1]])
    seed = np.median(corners, axis=0)
    dist = np.sqrt(((arr - seed) ** 2).sum(axis=2))
    threshold = 42.0
    candidate = dist < threshold

    background = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if candidate[y, x] and not background[y, x]:
                background[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if candidate[y, x] and not background[y, x]:
                background[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and candidate[ny, nx] and not background[ny, nx]:
                background[ny, nx] = True
                q.append((ny, nx))

    alpha = Image.fromarray(np.where(background, 0, 255).astype(np.uint8), "L")
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.7))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    return out


def rembg_matte(im: Image.Image, session) -> Image.Image:
    from rembg import remove

    out = remove(
        im.convert("RGBA"),
        session=session,
        post_process_mask=True,
        alpha_matting=False,
    )
    return out.convert("RGBA")


def trim_and_measure(rgba: Image.Image) -> tuple[Image.Image, dict]:
    arr = np.asarray(rgba)
    alpha = arr[..., 3]
    ys, xs = np.where(alpha > 18)
    if len(xs) == 0:
        raise ValueError("empty cutout after matting")
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    # Drop stray specks: ignore pixels that are almost fully transparent.
    cropped = rgba.crop((x0, y0, x1, y1))
    arr = np.asarray(cropped)
    alpha = arr[..., 3].astype(np.float32) / 255.0

    # Footprint: horizontal extent of the base of the object (bottom 8%).
    h, w = alpha.shape
    band = alpha[max(0, h - max(2, int(h * 0.08))):, :].sum(axis=0)
    occupied = np.where(band > 0.15 * max(1, band.max()))[0]
    if len(occupied):
        left = float(occupied.min()) / w
        right = float(occupied.max() + 1) / w
    else:
        left, right = 0.2, 0.8
    # Clamp: a single edge pixel should not claim the whole width.
    left = max(0.0, min(0.48, left))
    right = min(1.0, max(0.52, right))

    # Dominant colour from opaque foreground pixels.
    visible = arr[arr[..., 3] > 160][:, :3]
    if len(visible) > 0:
        sample = visible[:: max(1, len(visible) // 4000)].astype(np.float32)
        # quantise lightly then take the mode
        q = (sample // 24).astype(np.int32)
        keys = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
        vals, counts = np.unique(keys, return_counts=True)
        mode = vals[counts.argmax()]
        cell = sample[keys == mode].mean(axis=0)
        colour = "#%02x%02x%02x" % tuple(int(max(0, min(255, c))) for c in cell)
    else:
        colour = "#888888"

    return cropped, {"footprint": [round(left, 3), round(right, 3)], "colour": colour}


def main():
    products = load_products()
    manifest: dict[str, dict] = {}
    OUT_ROOT.mkdir(parents=True, exist_ok=True)

    session = None
    try:
        from rembg import new_session

        print("loading rembg u2net session ...", flush=True)
        session = new_session("u2net")
    except Exception as exc:  # pragma: no cover - optional dependency
        print(f"rembg unavailable, using simple matte fallback: {exc}", flush=True)

    # cache by source image so duplicate product images are processed once
    processed: dict[str, dict | None] = {}

    for p in products:
        image = (p["image"] or "").strip()
        if not image or "product-placeholder" in image:
            continue
        src_path = PUBLIC / image.lstrip("/")
        if not src_path.exists():
            continue

        key = str(src_path)
        if key not in processed:
            try:
                im = Image.open(src_path)
                im.load()
                mode = im.mode
                alpha_ok = False
                if mode in ("RGBA", "LA") or "transparency" in im.info:
                    test = im.convert("RGBA")
                    a = np.asarray(test)[..., 3]
                    alpha_ok = float((a < 250).mean()) > 0.02
                if alpha_ok:
                    rgba = im.convert("RGBA")
                    method = "alpha"
                else:
                    print(f"matting {image} ...", flush=True)
                    rgba = rembg_matte(im, session) if session else fallback_matte(im)
                    method = "rembg" if session else "matte"
                    a = np.asarray(rgba)[..., 3]
                    if float((a > 20).mean()) < 0.01:
                        raise ValueError("matte removed the whole image")

                cropped, meta = trim_and_measure(rgba)
                # Cap the longest side for page weight.
                cw, ch = cropped.size
                scale = min(1.0, MAX_SIDE / max(cw, ch))
                if scale < 1.0:
                    cropped = cropped.resize((max(1, round(cw * scale)), max(1, round(ch * scale))), Image.LANCZOS)

                rel = Path(image).with_suffix("")
                rel = Path(str(rel).replace("\\", "/"))
                out_rel = Path("cutouts") / rel.with_suffix(".webp")
                out_path = ROOT / "frontend" / "public" / out_rel
                out_path.parent.mkdir(parents=True, exist_ok=True)
                cropped.save(out_path, "WEBP", quality=88, method=5, lossless=False)

                processed[key] = {
                    "cutout": "/" + out_rel.as_posix(),
                    "width": int(cropped.size[0]),
                    "height": int(cropped.size[1]),
                    **meta,
                    "method": method,
                }
                print(f"  -> {out_rel.as_posix()} {cropped.size[0]}x{cropped.size[1]} ({method})", flush=True)
            except Exception as exc:
                print(f"SKIP {image}: {exc}", flush=True)
                processed[key] = None

        rec = processed[key]
        if rec is None:
            continue
        cat = p["category_slug"] or ""
        manifest[str(p["id"])] = {
            "id": p["id"],
            "slug": p["slug"],
            "name": p["name"],
            "category": cat,
            "department": p["department"] or "grocery",
            "ageRestricted": bool(p["age_restricted"]),
            "src": rec["cutout"],
            "width": rec["width"],
            "height": rec["height"],
            "aspect": round(rec["width"] / rec["height"], 3) if rec["height"] else 1,
            "footprint": rec["footprint"],
            "size": SIZE_BY_CATEGORY.get(cat, 30),
            "color": rec["colour"],
            "method": rec["method"],
        }

    # Fuel + forecourt props supplied by the business, served from public/images.
    extras = [
        ("fuel-barista-coffee", "Barista coffee", "/images/fuel-barista-coffee-cutout.png", "fuel"),
        ("fuel-car-wash-kit", "Car wash kit", "/images/fuel-car-wash-kit-cutout.png", "fuel"),
        ("fuel-synthetic-oil", "Synthetic oil", "/images/fuel-synthetic-oil-cutout.png", "fuel"),
    ]
    for eid, name, url, dept in extras:
        fpath = ROOT / "frontend" / "public" / url.lstrip("/")
        if not fpath.exists():
            continue
        im = Image.open(fpath).convert("RGBA")
        cropped, meta = trim_and_measure(im)
        cw, ch = cropped.size
        scale = min(1.0, MAX_SIDE / max(cw, ch))
        if scale < 1.0:
            cropped = cropped.resize((round(cw * scale), round(ch * scale)), Image.LANCZOS)
        out_rel = Path("cutouts") / "extras" / f"{eid}.webp"
        out_path = ROOT / "frontend" / "public" / out_rel
        out_path.parent.mkdir(parents=True, exist_ok=True)
        cropped.save(out_path, "WEBP", quality=88, method=5)
        manifest[f"extra:{eid}"] = {
            "id": f"extra:{eid}",
            "slug": eid,
            "name": name,
            "category": "fuel",
            "department": dept,
            "ageRestricted": False,
            "src": "/" + out_rel.as_posix(),
            "width": int(cropped.size[0]),
            "height": int(cropped.size[1]),
            "aspect": round(cropped.size[0] / cropped.size[1], 3),
            "footprint": meta["footprint"],
            "size": 28,
            "color": meta["colour"],
            "method": "supplied",
        }

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\nWrote {len(manifest)} cutout records -> {MANIFEST.relative_to(ROOT)}", flush=True)


if __name__ == "__main__":
    main()
