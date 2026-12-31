"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { minimumPrice, withinCap, discountPercent } from "@/lib/discount";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Plus,
  Edit3,
  Trash2,
  Loader2,
  ExternalLink,
  Tag,
  X,
  Image as ImageIcon,
} from "@/components/icons";
import Link from "next/link";
import {
  useAdminSpecials,
  useAdminSpecialDetail,
  useCreateAdminSpecial,
  useUpdateAdminSpecial,
  useDeleteAdminSpecial,
  useRemoveBannerFromSale,
  useSyncSaleProducts,
  useAllProducts,
} from "@/lib/query";
import { buildBannerPool } from "@/components/admin/BannerDesignEditor";
import { getCutout } from "@/components/banner-engine";
import { mediaUrl } from "@/lib/media";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "sonner";
import {
  fadeUpTight as fadeUp,
  staggerTight as stagger,
  trans,
} from "@/lib/motion/variants";
import PageHeader from "@/components/admin/PageHeader";
import SearchInput from "@/components/admin/SearchInput";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import ErrorState from "@/components/admin/ErrorState";
import { SaleStatusBadge } from "@/components/admin/StatusBadge";
import { SpargsIcon, SpargsScene } from "@/icons/spargs";
import {
  hasRole,
  type Product,
  type Special,
} from "@/types";
import { formatZar } from '@/lib/money';
import { formatDate } from '@/lib/dates'
import Select from '@/components/ui/select'
import Checkbox from '@/components/ui/checkbox'
import DatePicker from '@/components/ui/date-picker'
import {
  BannerDesignEditor,
  buildSaleBannerSeed,
  type BannerEditorSeed,
  type SaleBannerSource,
} from '@/components/admin/BannerDesignEditor'
import type { BannerProduct } from '@/components/banner-engine'

const SALE_ROLES = ["developer", "store_owner", "store_manager"];

function fmtDate(d: string | null | undefined) {
  // An unset date in an admin form stays empty; a set one uses the house format.
  if (!d) return "";
  return formatDate(d);
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

interface SaleEditorProps {
  initial: Special | null;
  isDeveloper: boolean;
  products: Product[];
  pool: BannerProduct[];
  onClose: () => void;
}

/** Shape the current sale form state into the banner-prefill source. */
function saleSourceFromForm(args: {
  id: number;
  slug: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  selected: Record<number, string>;
  products: Product[];
}): SaleBannerSource {
  const { id, slug, title, description, startDate, endDate, selected, products } = args;
  return {
    id,
    slug,
    title: title.trim(),
    description: description.trim() || null,
    start_date: startDate,
    end_date: endDate,
    products: Object.entries(selected).map(([pid, price]) => {
      const product = products.find((p) => p.id === Number(pid));
      return {
        id: Number(pid),
        name: product?.name,
        price: product?.price,
        sale_price: product?.sale_price,
        special_price: price !== "" ? Number(price) : null,
        unit: product?.unit,
        department: product?.department,
        category: product?.category ? { slug: product.category.slug } : null,
      };
    }),
  };
}

function SaleEditor({
  initial,
  isDeveloper,
  products,
  pool,
  onClose,
}: SaleEditorProps) {
  const shouldReduce = useReducedMotion();
  const pillsContentRef = useRef<HTMLDivElement>(null);
  const [pillsHeight, setPillsHeight] = useState<number | null>(null);
  const createMut = useCreateAdminSpecial();
  const updateMut = useUpdateAdminSpecial();
  const syncMut = useSyncSaleProducts();
  const removeBannerMut = useRemoveBannerFromSale();
  const settings = useQuery({ queryKey: ["discount-settings"], queryFn: api.getDiscountSettings });
  const cap = settings.data?.data.max_discount_percent;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [startDate, setStartDate] = useState(
    initial?.start_date?.slice(0, 10) ?? "",
  );
  const [endDate, setEndDate] = useState(initial?.end_date?.slice(0, 10) ?? "");
  const [active, setActive] = useState(initial?.is_active ?? true);
  // productId -> special price as typed ('' = keep the product's own price)
  const [selected, setSelected] = useState<Record<number, string>>(() => {
    const map: Record<number, string> = {};
    for (const p of initial?.products ?? []) {
      map[p.id] =
        p.special_price != null ? Number(p.special_price).toFixed(2) : "";
    }
    return map;
  });
  const [needsBanner, setNeedsBanner] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // After saving a sale that asked for a banner, offer a clear next step.
  const [bannerPrompt, setBannerPrompt] = useState(false);
  const [bannerSeed, setBannerSeed] = useState<BannerEditorSeed | null>(null);
  const [removingBanner, setRemovingBanner] = useState(false);
  // The sale row this editor has already persisted. After a partial failure
  // (sale created, product sync failed) a retry must UPDATE that row instead
  // of creating a second sale.
  const [savedSale, setSavedSale] = useState<Special | null>(initial);

  const visibleProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const list = q
      ? products.filter((p) => p.name.toLowerCase().includes(q))
      : products;
    // Selected products first, then the rest — the picker stays predictable.
    // Selection values are stored as "" (empty string) so check key presence,
    // not truthiness.
    return [...list].sort(
      (a, b) =>
        Number(selected[b.id] !== undefined) -
        Number(selected[a.id] !== undefined),
    );
  }, [products, productSearch, selected]);

  // The selection shown as pills at the top of the picker, mirroring the
  // banner editor's product selection so chosen products are always visible.
  const selectedProducts = useMemo(
    () => products.filter((p) => selected[p.id] !== undefined),
    [products, selected],
  );

  // Measure the pills row itself so the collapsing wrapper animates to its
  // real height (including when the pills wrap onto another line), which
  // reflows everything below in lockstep instead of jumping.
  useLayoutEffect(() => {
    const el = pillsContentRef.current;
    if (!el) return;
    const measure = () => setPillsHeight(el.getBoundingClientRect().height);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggleProduct = (id: number) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[id] !== undefined) delete next[id];
      else next[id] = "";
      return next;
    });
  };

  const selectedCount = Object.keys(selected).length;
  const linkedBanner = initial?.banner ?? null;

  const formatMoney = (value: number | string | null | undefined) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return "0.00";
    return numeric.toFixed(2);
  };

  const validate = (): string | null => {
    if (!title.trim()) return "Title is required";
    if (!startDate) return "Start date is required";
    if (!endDate) return "End date is required";
    if (endDate <= startDate) return "End date must be after the start date";
    if (selectedCount === 0)
      return "A discount needs at least one product — pick the products below";
    for (const [pid, price] of Object.entries(selected)) {
      const product = products.find(p => p.id === Number(pid));
      if (product && cap != null && price !== "" && !withinCap(Number(product.price), Number(price), cap)) {
        return `The discount for ${product.name} exceeds the ${cap}% limit.`;
      }
      if (price !== "" && (isNaN(Number(price)) || Number(price) < 0)) {
        return `The special price for ${products.find((p) => p.id === Number(pid))?.name ?? "a product"} must be a number`;
      }
    }
    return null;
  };

  const save = async () => {
    const problem = validate();
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError(null);
    setSaving(true);

    try {
      // No slug: the API derives a unique one from the title and keeps it
      // stable across edits.
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || null,
        start_date: startDate,
        end_date: endDate,
        is_active: active,
      };

      const saved = savedSale
        ? (await updateMut.mutateAsync({ id: savedSale.id, ...payload } as never))
            .data
        : (await createMut.mutateAsync(payload)).data;
      if (!savedSale) setSavedSale(saved);

      // Full product sync — the selection IS the sale's product list. Kept
      // in its own try so a failure can say the sale itself is already saved.
      const hadProducts = (initial?.products?.length ?? 0) > 0;
      if (selectedCount > 0 || hadProducts) {
        const entries = Object.entries(selected).map(([pid, price]) => {
          const entry: { product_id: number; special_price?: number } = {
            product_id: Number(pid),
          };
          if (price !== "") entry.special_price = Number(price);
          return entry;
        });
        try {
          const synced = await syncMut.mutateAsync({ id: saved.id, products: entries });
          setSavedSale(synced.data);
        } catch (e) {
          setFormError(
            `The discount was saved, but its products could not be updated: ${(e as Error).message}. Press Save again to retry.`,
          );
          return;
        }
      }

      const wasExisting = Boolean(savedSale);
      toast.success(wasExisting ? "Discount updated" : "Discount created");

      // Nothing banner-related happens automatically: if the manager ticked
      // "this sale needs a banner", offer the prefilled editor as the next
      // step and let them publish explicitly.
      if (needsBanner && !linkedBanner) {
        setBannerSeed(
          buildSaleBannerSeed(
            saleSourceFromForm({
              id: saved.id,
              slug: saved.slug,
              title,
              description,
              startDate,
              endDate,
              selected,
              products,
            }),
            pool,
          ),
        );
        setBannerPrompt(true);
        return;
      }

      onClose();
    } catch (e) {
      setFormError((e as Error).message || "Could not save the discount");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="text-sm font-medium text-gray-500 hover:text-gray-800 flex items-center gap-1.5 disabled:opacity-50"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          Back to discounts
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-3xl font-bold text-gray-900">
            <SpargsIcon name="discounts" size={28} treatment="accent" />
            {savedSale ? `Edit discount — ${savedSale.title}` : "New discount"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Products, prices, and an optional banner in one flow
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 rounded-lg disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark disabled:opacity-60 flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {savedSale ? "Save changes" : "Create discount"}
          </button>
        </div>
      </div>

      {formError && (
        <p
          className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4"
          role="alert"
        >
          {formError}
        </p>
      )}

      <div className="space-y-6">
        {/* Sale details */}
        <section>
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Discount</h3>
          <div className="space-y-3">
            <div>
              <label
                htmlFor="sale-title"
                className="text-xs font-medium text-gray-500 block mb-1"
              >
                Title *
              </label>
              <input
                id="sale-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Spring Freshness Discount"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <p className="text-sm text-gray-600">This sale applies to all SPARGS stores.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="sale-start"
                  className="text-xs font-medium text-gray-500 block mb-1"
                >
                  Start date *
                </label>
                <DatePicker
                  id="sale-start"
                  placeholder="Start date"
                  value={startDate}
                  onChange={setStartDate}
                  rangeStart={startDate}
                  rangeEnd={endDate}
                  maxDate={endDate || undefined}
                />
              </div>
              <div>
                <label
                  htmlFor="sale-end"
                  className="text-xs font-medium text-gray-500 block mb-1"
                >
                  End date *
                </label>
                <DatePicker
                  id="sale-end"
                  placeholder="End date"
                  value={endDate}
                  onChange={setEndDate}
                  rangeStart={startDate}
                  rangeEnd={endDate}
                  minDate={startDate || undefined}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="sale-description"
                className="text-xs font-medium text-gray-500 block mb-1"
              >
                Description
              </label>
              <textarea
                id="sale-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Shown on the discount page"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <Checkbox
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Discount active
            </label>
          </div>
        </section>

        {/* Products */}
        <section>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-gray-900">
              Products *
              <span className="ml-2 text-xs font-normal text-gray-400">
                {selectedCount} selected
              </span>
            </h3>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Every product in a discount gets the special price you set — leave the
            price empty to keep the product&rsquo;s own price.
          </p>
          {!!initial?.unavailable_products?.length && (
            <div role="status" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-medium">Unavailable products are hidden from this sale</p>
              <p>{initial.unavailable_products.map(p => p.name).join(', ')}. They will appear again when available, if the sale is active.</p>
            </div>
          )}
          {cap != null && <p className="mb-2 text-xs text-gray-600">Maximum discount {cap}% · {selectedCount} products selected</p>}
          {savedSale?.wins_count != null && savedSale.overridden_count != null && (
            <div className="mb-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
              <p className="font-medium text-gray-900">Last saved pricing results</p>
              <p className="text-gray-700">{savedSale.wins_count} winning · {savedSale.overridden_count} overridden</p>
              {savedSale.overridden_count > 0 && (
                <p className="mt-1 text-xs text-gray-600">
                  A cheaper product price or another active discount takes precedence for overridden products.
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500">Results update after saving.</p>
            </div>
          )}

          {/* Selected products as pills at the top of the picker, like the banner editor. */}
          <motion.div
            initial={false}
            animate={{
              height:
                selectedProducts.length > 0
                  ? (pillsHeight ?? "auto")
                  : 0,
            }}
            transition={shouldReduce ? { duration: 0 } : trans.layout}
            className="overflow-hidden"
          >
            <div
              ref={pillsContentRef}
              className={selectedProducts.length > 0 ? "pb-3" : undefined}
            >
              <div className="flex flex-wrap gap-1.5">
                <AnimatePresence
                  initial={false}
                  mode={shouldReduce ? "sync" : "popLayout"}
                >
                  {selectedProducts.map((p) => {
                    // Prefer the banner cutout so the pill matches the banner
                    // editor's picker exactly; fall back to the catalogue image
                    // normalised to a same-origin path (the API's absolute origin
                    // may not be reachable from the browser).
                    const imageSrc =
                      getCutout(p.id)?.src || mediaUrl(p.image) || null;
                    return (
                      <motion.span
                        key={p.id}
                        layout={shouldReduce ? false : "position"}
                        initial={
                          shouldReduce ? false : { opacity: 0, scale: 0.88 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          shouldReduce
                            ? undefined
                            : {
                                opacity: 0,
                                scale: 0.88,
                                transition: trans.exit,
                              }
                        }
                        transition={
                          shouldReduce ? { duration: 0 } : trans.enter
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 py-1 pl-1 pr-1.5 text-xs text-gray-700"
                      >
                        {imageSrc && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={imageSrc}
                            alt=""
                            className="h-5 w-5 object-contain"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (!img.dataset.fallback) {
                                img.dataset.fallback = "1";
                                img.src = "/brand/product-placeholder-v2.webp";
                              }
                            }}
                          />
                        )}
                        <span className="max-w-[130px] truncate">{p.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleProduct(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <X size={12} />
                        </button>
                      </motion.span>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          <div className="relative mb-2">
            <input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products…"
              aria-label="Search products to add to the discount"
              className="w-full pl-3 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>
          <div className="max-h-[28rem] overflow-y-auto border border-gray-200 rounded-lg divide-y">
            {visibleProducts.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-gray-400">
                No products match &ldquo;{productSearch}&rdquo;
              </p>
            )}
            {visibleProducts.map((p) => {
              const isSel = selected[p.id] !== undefined;
              const priceStr = selected[p.id] ?? "";
              const base = Number(p.price);
              const blocked = isSel && priceStr !== "" && cap != null && !withinCap(base, Number(priceStr), cap);
              return (
                <motion.div
                  key={p.id}
                  layout={shouldReduce ? false : "position"}
                  transition={shouldReduce ? { duration: 0 } : trans.layout}
                  className={`px-3 py-2 flex flex-wrap items-center gap-3 ${blocked ? "bg-red-50" : isSel ? "bg-primary/5" : ""}`}
                >
                  <Checkbox
                    checked={isSel}
                    onChange={() => toggleProduct(p.id)}
                    aria-label={`Include ${p.name} in the discount`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {p.unit} · {formatZar(base)}
                    </p>
                  </div>
                  {isSel && (
                    <label className="flex items-center gap-1 text-xs text-gray-600">
                      % off
                      <input type="number" min="0" max={cap ?? 100} step="0.01"
                        key={`${p.id}-${priceStr}`}
                        defaultValue={priceStr === "" ? "" : discountPercent(base, Number(priceStr))}
                        aria-label={`Percent off for ${p.name}`}
                        onBlur={e => {
                          const value = e.target.value;
                          if (value === "") return;
                          const percent = Number(value);
                          if (Number.isFinite(percent) && percent >= 0 && percent <= 100) {
                            setSelected(prev => ({ ...prev, [p.id]: (Math.round(base * (1 - percent / 100) * 100) / 100).toFixed(2) }));
                          }
                        }}
                        className="w-16 rounded-lg border border-gray-200 px-2 py-1.5 text-right" />
                    </label>
                  )}
                  {isSel && (
                    <label className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-gray-500">R</span>
                      <input
                        value={priceStr}
                        onChange={(e) =>
                          setSelected((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                        inputMode="decimal"
                        placeholder={formatMoney(base)}
                        aria-label={`Special price for ${p.name} (empty keeps ${formatZar(base)})`}
                        className="w-20 px-2 py-1.5 border border-gray-200 rounded-lg text-sm text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                      />
                    </label>
                  )}
                  {blocked && <p className="w-full text-xs text-red-700">Minimum price with the current cap is {formatZar(minimumPrice(base, cap!))}.</p>}
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Banner */}
        <section>
          <h3 className="text-sm font-semibold text-gray-900 mb-1">Banner</h3>
          {linkedBanner ? (
            <>
              <div className="flex items-center gap-2 text-sm">
                <span className="flex items-center gap-1 text-green-700 font-medium">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Banner created
                </span>
                <Link
                  href="/admin/banners"
                  className="text-primary hover:underline font-medium"
                >
                  Edit “{linkedBanner.name}”
                </Link>
                <button
                  type="button"
                  onClick={() => setRemovingBanner(true)}
                  disabled={removingBanner}
                  className="text-xs text-red-600 hover:text-red-800 underline underline-offset-4 font-medium disabled:opacity-50"
                  aria-label={`Remove banner from ${linkedBanner.name}`}
                >
                  Remove banner
                </button>
              </div>
              <p className="text-[11px] text-gray-400 mt-1">
                Removing unlinks this sale from the banner — the banner record
                itself stays in your banner library.
              </p>
            </>
          ) : (
            <>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <Checkbox
                  checked={needsBanner}
                  onChange={(e) => setNeedsBanner(e.target.checked)}
                />
                This sale needs a home-page banner
              </label>
              <p className="text-[11px] text-gray-400 mt-2">
                Optional. After you save the discount we&rsquo;ll offer a
                ready-made banner to tweak and publish — nothing goes live by
                itself.
              </p>
            </>
          )}
        </section>
      </div>

      {/* After-save prompt: one clear next step for the optional banner */}
      {bannerPrompt && savedSale && !linkedBanner && (
        <div className="mt-6 rounded-xl border border-primary/25 bg-primary/5 p-4 flex flex-wrap items-center gap-3 justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">
              Discount saved. Create a banner for it now?
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              The banner starts as a draft — you choose whether to publish it.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBannerSeed(
                  buildSaleBannerSeed(
                    saleSourceFromForm({
                      id: savedSale.id,
                      slug: savedSale.slug,
                      title,
                      description,
                      startDate,
                      endDate,
                      selected,
                      products,
                    }),
                    pool,
                  ),
                );
                setBannerPrompt(false);
              }}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark"
            >
              Create a banner for this sale
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900"
            >
              Not now
            </button>
          </div>
        </div>
      )}

      {bannerSeed && (
        <BannerDesignEditor
          seed={bannerSeed}
          pool={pool}
          onClose={() => setBannerSeed(null)}
          onSaved={() => {
            setBannerSeed(null);
            onClose();
          }}
        />
      )}

      <ConfirmDialog
        open={removingBanner && Boolean(linkedBanner)}
        title="Remove banner from this discount?"
        body={
          linkedBanner
            ? `“${linkedBanner.name}” will be unlinked from this sale. The banner itself stays in your library — only the sale link is removed.`
            : ""
        }
        confirmLabel="Remove banner"
        loading={removeBannerMut.isPending}
        onConfirm={() => {
          if (linkedBanner && savedSale) {
            removeBannerMut.mutate(savedSale.id, {
              onSuccess: () => {
                toast.success("Banner removed from sale");
                setRemovingBanner(false);
              },
              onError: (e) => {
                toast.error((e as Error).message);
                setRemovingBanner(false);
              },
            });
          }
        }}
        onClose={() => setRemovingBanner(false)}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

function DiscountLimitEditor() {
  const client = useQueryClient();
  const settings = useQuery({ queryKey: ["discount-settings"], queryFn: api.getDiscountSettings });
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const current = settings.data?.data.max_discount_percent;
  const save = async () => {
    const value = Number(draft);
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      setMessage("Enter a whole percentage between 1 and 100.");
      return;
    }
    setSaving(true);
    try {
      const result = await api.updateDiscountSettings({ max_discount_percent: value });
      client.setQueryData(["discount-settings"], result);
      setDraft("");
      setMessage("Discount limit saved.");
    } catch {
      setMessage("Could not save the discount limit.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="mb-5 rounded-xl border border-gray-200 bg-white p-4">
      <h2 className="font-semibold text-gray-900">Maximum discount</h2>
      <p className="mb-3 text-sm text-gray-600">
        {settings.isError ? "Unable to load the current limit." : current != null ? `Current limit is ${current}%.` : "Loading limit…"}
      </p>
      <div className="flex items-center gap-2">
        <input type="number" min="1" max="100" step="1" aria-label="Maximum discount percentage"
          placeholder={current != null ? String(current) : "Percent"} value={draft}
          onChange={e => setDraft(e.target.value)} className="w-24 rounded-lg border px-3 py-2" />
        <button type="button" disabled={saving || !draft} onClick={() => void save()}
          className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-50">Save limit</button>
      </div>
      {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    </section>
  );
}

export default function SpecialsAdminClient() {
  const { user } = useAuthStore();
  const canManage = hasRole(user, SALE_ROLES);
  const isDeveloper = user?.role === "developer";

  const {
    data: specials = [],
    isLoading,
    error,
    refetch,
  } = useAdminSpecials({ enabled: canManage });
  // useStores/useAllProducts hit public read endpoints (the catalogue and
  // /stores page use them) — no admin data is exposed by fetching them.
  const { data: products = [], isLoading: productsLoading } = useAllProducts();
  const deleteMut = useDeleteAdminSpecial();

  const pool = useMemo(() => buildBannerPool(products), [products]);

  const [search, setSearch] = useState("");
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<Special | null>(null);
  // Sale picked for the standalone "Create banner" action on the list.
  const [bannerSale, setBannerSale] = useState<SaleBannerSource | null>(null);

  const { data: editingDetail } = useAdminSpecialDetail(
    showEditor && editingId != null ? editingId : null,
    canManage,
  );
  const editing =
    (showEditor && editingId != null ? editingDetail : null) ?? null;

  const filtered = useMemo(
    () =>
      specials.filter(
        (s) =>
          !search.trim() ||
          s.title.toLowerCase().includes(search.toLowerCase()),
      ),
    [specials, search],
  );

  if (!canManage) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          icon={Tag}
          title="Discounts access only"
          hint="Discounts are managed by store owners, managers, and developers. Ask an owner for access."
          action={
            <Link
              href="/admin/dashboard"
              className="px-4 py-2 text-sm font-medium text-primary hover:underline"
            >
              Back to Dashboard
            </Link>
          }
        />
      </main>
    );
  }

  // Editor is a full page view — a 20+ row product picker deserves the
  // whole canvas (real scroll, no dialog), not a centered modal.
  if (showEditor) {
    if (editingId != null && editingDetail == null) {
      return (
        <main className="max-w-5xl mx-auto px-4 py-8" aria-busy="true">
          <div className="space-y-4">
            <div className="h-4 w-32 bg-gray-100 rounded animate-pulse" />
            <div className="h-10 w-72 bg-gray-100 rounded-xl animate-pulse" />
            <div className="h-96 bg-gray-100 rounded-xl animate-pulse" />
          </div>
        </main>
      );
    }
    return (
      <SaleEditor
        key={editingId ?? "new"}
        initial={editing}
        isDeveloper={isDeveloper}
        products={products}
        pool={pool}
        onClose={() => {
          setShowEditor(false);
          setEditingId(null);
        }}
      />
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <motion.div initial="hidden" animate="show" variants={stagger}>
        <motion.div variants={fadeUp}>
          <PageHeader
            title="Discounts"
            icon={<SpargsIcon name="discounts" size={28} treatment="accent" />}
            subtitle={`${specials.length} discount${specials.length === 1 ? "" : "s"}`}
            actions={
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setShowEditor(true);
                }}
                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark flex items-center gap-2"
              >
                <Plus size={16} /> New discount
              </button>
            }
          />
        </motion.div>

        {isDeveloper && <DiscountLimitEditor />}
        <motion.div variants={fadeUp} className="mb-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search discounts by title…"
          />
        </motion.div>

        {error && (
          <motion.div variants={fadeUp} className="mb-6">
            <ErrorState
              message={(error as Error).message}
              onRetry={() => refetch()}
            />
          </motion.div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse h-16"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            art={search ? <SpargsScene name="search" width={220} /> : <SpargsScene name="discounts" width={220} />}
            title={search ? `No discounts match “${search}”` : "No discounts yet"}
            hint={
              search
                ? "Try a different search."
                : "Create your first discount — products, prices, and an optional banner in one flow."
            }
            action={
              !search && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setShowEditor(true);
                  }}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark flex items-center gap-2"
                >
                  <Plus size={16} /> New discount
                </button>
              )
            }
          />
        ) : (
          <motion.div
            variants={fadeUp}
            className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y"
          >
            {filtered.map((s) => (
              <div
                key={s.id}
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("button, a, input")) return;
                  setEditingId(s.id);
                  setShowEditor(true);
                }}
                className="p-4 flex flex-wrap items-center gap-x-4 gap-y-2 cursor-pointer hover:bg-gray-50"
              >
                <SaleStatusBadge special={s} />
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-sm truncate">
                      {s.title}
                    </span>
                    <span className="text-xs text-gray-400 truncate shrink-0">
                      /{s.slug}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>
                      {fmtDate(s.start_date)} → {fmtDate(s.end_date)}
                    </span>
                    <span>· {s.products?.length ?? 0} products</span>
                    <span>· All SPARGS stores</span>
                    {s.banner ? (
                      <Link
                        href="/admin/banners"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <ImageIcon size={11} /> {s.banner.name}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={productsLoading}
                        onClick={() => setBannerSale(s as SaleBannerSource)}
                        aria-label={`Create banner for ${s.title}`}
                        className="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-50"
                      >
                        <ImageIcon size={11} /> Create banner
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/specials/${s.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`View ${s.title} page`}
                    className="p-2 text-gray-400 hover:text-primary rounded-lg"
                  >
                    <ExternalLink size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(s.id);
                      setShowEditor(true);
                    }}
                    aria-label={`Edit ${s.title}`}
                    className="p-2 text-gray-400 hover:text-primary rounded-lg"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(s)}
                    aria-label={`Delete ${s.title}`}
                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </motion.div>

      <ConfirmDialog
        open={deleting != null}
        title="Delete this discount?"
        body={
          deleting
            ? `“${deleting.title}” and its product list will be removed. A linked banner keeps working but loses its discount link.`
            : ""
        }
        confirmLabel="Delete discount"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleting) {
            deleteMut.mutate(deleting.id, {
              onSuccess: () => {
                toast.success("Discount deleted");
                setDeleting(null);
              },
              onError: (e) => toast.error((e as Error).message),
            });
          }
        }}
        onClose={() => setDeleting(null)}
      />

      {bannerSale && (
        <BannerDesignEditor
          key={bannerSale.id}
          seed={buildSaleBannerSeed(bannerSale, pool)}
          pool={pool}
          onClose={() => setBannerSale(null)}
          onSaved={() => setBannerSale(null)}
        />
      )}
    </main>
  );
}
