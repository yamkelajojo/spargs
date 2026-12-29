"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Modal from "@/components/admin/Modal";
import { MorphingModal } from "@/components/admin/MorphingModal";
import { trans } from "@/lib/motion/variants";
import Select from "@/components/ui/select";
import DatePicker from "@/components/ui/date-picker";
import ColorPicker from "@/components/ui/color-picker";
import Checkbox from "@/components/ui/checkbox";
import { useCreateBanner, useUpdateBanner } from "@/lib/query";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  Loader2,
  Save,
  Search,
  X,
} from "@/components/icons";
import {
  BannerCanvas,
  buildSampleSpec,
  cloneSpec,
  createEmptySpec,
  defaultThemeFor,
  fromCatalogProduct,
  fromResolvedProduct,
  getDesignMeta,
  getRecipe,
  groupedDesigns,
  percentOff,
  resolveDesignProducts,
  resolveRecipeTokens,
  suggestTemplateForProducts,
  templateThemeOptions,
  toPrice,
  type BannerDesignBadge,
  type BannerDesignDates,
  type BannerDesignId,
  type BannerDesignSpec,
  type BannerProduct,
  type ClusterLayout,
} from "@/components/banner-engine";
import { formatZar } from "@/lib/money";
import type { Banner, Product } from "@/types";

/** Turn the catalogue feed into stage-ready products (only ones with a cutout). */
export function buildBannerPool(products: Product[]): BannerProduct[] {
  const out: BannerProduct[] = [];
  for (const product of products) {
    const bp = fromCatalogProduct(product);
    if (bp) out.push(bp);
  }
  return out;
}

/** Build a live lookup: catalogue pool first, resolved API products win. */
export function buildProductLookup(
  pool: BannerProduct[],
  resolved: BannerProduct[] = [],
): Map<string, BannerProduct> {
  const map = new Map<string, BannerProduct>();
  for (const product of pool) map.set(String(product.id), product);
  for (const product of resolved) map.set(String(product.id), product);
  return map;
}

function withoutProducts(spec: BannerDesignSpec): BannerDesignSpec {
  const copy: BannerDesignSpec = { ...spec };
  delete copy.products;
  return copy;
}

/* ------------------------------------------------------------------ */
/*  Sale → banner seed                                                 */
/* ------------------------------------------------------------------ */

export interface SaleBannerSource {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  products?: Array<{
    id: number;
    name?: string;
    price?: number | string | null;
    sale_price?: number | string | null;
    special_price?: number | string | null;
    unit?: string | null;
    department?: string | null;
    category?: { slug?: string | null } | null;
  }>;
}

export interface BannerEditorSeed {
  name?: string;
  status?: "draft" | "published";
  start_date?: string | null;
  end_date?: string | null;
  special_id?: number | null;
  special_title?: string | null;
  design?: BannerDesignSpec;
}

/**
 * Prefill a new-format banner for a sale: suitable template, the sale's
 * products (with cutouts), live "Up to X% off" badge, dates, sale CTA and a
 * draft status so publishing stays an explicit manager action.
 */
export function buildSaleBannerSeed(
  sale: SaleBannerSource,
  pool: BannerProduct[],
): BannerEditorSeed {
  const lookup = buildProductLookup(pool);
  const saleProducts = sale.products ?? [];
  const withCutout = saleProducts.filter((p) => lookup.has(String(p.id)));
  const chosen = (withCutout.length > 0 ? withCutout : saleProducts).slice(0, 7);

  const productIds: number[] = [];
  const resolvedProducts: BannerProduct[] = [];
  let bestPct = 0;
  let discounted = 0;

  for (const p of chosen) {
    const cut = lookup.get(String(p.id));
    const base = toPrice(p.price) ?? 0;
    const special = toPrice(p.special_price);
    const salePrice = toPrice(p.sale_price);
    const candidates = [base];
    if (special !== null) candidates.push(special);
    if (salePrice !== null) candidates.push(salePrice);
    const final = candidates.length > 1 ? Math.min(...candidates) : base;
    const pct = percentOff(final, base);
    if (pct >= 1) discounted += 1;
    if (pct > bestPct) bestPct = pct;

    productIds.push(p.id);
    if (cut) {
      resolvedProducts.push({
        ...cut,
        name: p.name ?? cut.name,
        price: final,
        was: pct >= 1 ? base : null,
        unit: p.unit ?? cut.unit ?? null,
      });
    }
  }

  const categories = chosen.map((p) => {
    const cut = lookup.get(String(p.id));
    return {
      category: cut?.category ?? p.category?.slug ?? "",
      department: cut?.department ?? p.department ?? null,
    };
  });
  const template = suggestTemplateForProducts(categories);

  const badge: BannerDesignBadge | null =
    bestPct >= 1
      ? chosen.length === 1 && discounted === 1
        ? { value: `${bestPct}% off` }
        : { value: `Up to ${bestPct}% off`, label: "selected items" }
      : null;

  const start = (sale.start_date ?? "").slice(0, 10);
  const end = (sale.end_date ?? "").slice(0, 10);
  const count = chosen.length || saleProducts.length;
  const design = createEmptySpec(template, {
    eyebrow: "On sale now",
    title: sale.title,
    subtitle:
      sale.description?.trim() ||
      `${count} product${count === 1 ? "" : "s"} at special prices`,
    badge,
    badgeMode: "auto",
    dates: start || end ? { start, end } : null,
    cta: { label: "Shop the sale", href: `/specials/${sale.slug}` },
    productIds,
    products: resolvedProducts,
  });

  return {
    name: `${sale.title} banner`,
    status: "draft",
    start_date: start || null,
    end_date: end || null,
    special_id: sale.id,
    special_title: sale.title,
    design,
  };
}

/* ------------------------------------------------------------------ */
/*  Template gallery                                                   */
/* ------------------------------------------------------------------ */

const GALLERY_GROUPS = groupedDesigns();

function StageContent({ children }: { children: ReactNode }) {
  const shouldReduce = useReducedMotion();
  return (
    <motion.div
      initial={
        shouldReduce ? false : { opacity: 0, y: 8, filter: "blur(2px)" }
      }
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={
        shouldReduce
          ? undefined
          : {
              opacity: 0,
              y: 4,
              filter: "blur(2px)",
              transition: trans.exit,
            }
      }
      transition={
        shouldReduce ? { duration: 0 } : { ...trans.enter, delay: 0.02 }
      }
    >
      {children}
    </motion.div>
  );
}

export function NewBannerModal({
  open,
  pool,
  loadingProducts = false,
  onClose,
  panelLayoutId,
  labelLayoutId,
}: {
  open: boolean;
  pool: BannerProduct[];
  loadingProducts?: boolean;
  onClose: () => void;
  panelLayoutId?: string;
  labelLayoutId?: string;
}) {
  const [template, setTemplate] = useState<BannerDesignId | null>(null);
  const [seed, setSeed] = useState<BannerDesignSpec | null>(null);
  const wasOpen = useRef(false);

  // Every fresh open starts at the template gallery, but keep the current
  // stage mounted while the dialog is morphing closed.
  useEffect(() => {
    if (open && !wasOpen.current) {
      setTemplate(null);
      setSeed(null);
    }
    wasOpen.current = open;
  }, [open]);

  const lookup = useMemo(() => buildProductLookup(pool), [pool]);
  const groups = useMemo(
    () =>
      GALLERY_GROUPS.map((group) => ({
        ...group,
        designs: group.designs.map((meta) => {
          const spec = buildSampleSpec(meta.id, pool);
          return {
            meta,
            spec,
            products: resolveDesignProducts(spec, lookup),
          };
        }),
      })),
    [pool, lookup],
  );

  return (
    <MorphingModal
      open={open}
      onClose={onClose}
      title="New Banner"
      size="xl"
      dialogId="new-banner-dialog"
      panelLayoutId={panelLayoutId}
      labelLayoutId={labelLayoutId}
    >
      <AnimatePresence mode="wait" initial={false}>
        {template && seed ? (
          <StageContent key="editor">
            <BannerDesignEditor
              embedded
              banner={null}
              seed={{ design: seed }}
              pool={pool}
              onClose={onClose}
              onBack={() => {
                setTemplate(null);
                setSeed(null);
              }}
            />
          </StageContent>
        ) : (
          <StageContent key="gallery">
            <p className="text-sm text-gray-500 mb-4">
              Choose a look. Everything can be changed afterwards, and product
              photos and prices always come live from the catalogue.
            </p>
            {loadingProducts ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
                <Loader2 size={16} className="animate-spin" /> Loading product
                photos…
              </div>
            ) : (
              <div className="space-y-7">
                {groups.map((group) => (
                  <section key={group.id}>
                    <div className="mb-2.5">
                      <h3 className="text-sm font-semibold text-gray-900">
                        {group.name}
                      </h3>
                      <p className="text-xs text-gray-500">{group.blurb}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {group.designs.map(({ meta, spec, products }) => (
                        <button
                          key={meta.id}
                          type="button"
                          onClick={() => {
                            setTemplate(meta.id);
                            setSeed(spec);
                          }}
                          aria-label={`Use ${meta.name} template`}
                          className="group text-left rounded-xl overflow-hidden border border-gray-200 bg-white hover:border-primary hover:shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        >
                          <div className="relative aspect-[16/7] w-full overflow-hidden bg-gray-900">
                            <BannerCanvas
                              spec={spec}
                              products={products}
                              mode="thumb"
                              className="h-full w-full"
                            />
                          </div>
                          <div className="px-3 py-2">
                            <p className="text-sm font-medium text-gray-900 group-hover:text-primary">
                              {meta.name}
                            </p>
                            <p className="text-[11px] text-gray-500 line-clamp-1">
                              {meta.blurb}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </StageContent>
        )}
      </AnimatePresence>
    </MorphingModal>
  );
}

/* ------------------------------------------------------------------ */
/*  Editor                                                             */
/* ------------------------------------------------------------------ */

const EMPTY_CTA = { label: "Shop now", href: "/products" };

export function BannerDesignEditor({
  banner,
  seed,
  pool,
  onClose,
  onSaved,
  onBack,
  embedded = false,
}: {
  banner?: Banner | null;
  seed?: BannerEditorSeed | null;
  pool: BannerProduct[];
  onClose: () => void;
  onSaved?: (banner: Banner) => void;
  onBack?: () => void;
  /** Render body + footer inside an existing modal shell instead of Modal. */
  embedded?: boolean;
}) {
  const initialSpec = useMemo(
    () =>
      cloneSpec(
        banner?.design ??
          seed?.design ??
          createEmptySpec("sunlit-market"),
      ),
    [banner, seed],
  );

  const initialStart = (
    banner?.start_date ??
    seed?.start_date ??
    initialSpec.dates?.start ??
    ""
  ).slice(0, 10);
  const initialEnd = (
    banner?.end_date ??
    seed?.end_date ??
    initialSpec.dates?.end ??
    ""
  ).slice(0, 10);

  const [name, setName] = useState(banner?.name ?? seed?.name ?? "");
  const [status, setStatus] = useState<"draft" | "published">(
    banner?.status ?? seed?.status ?? "draft",
  );
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [spec, setSpec] = useState<BannerDesignSpec>(initialSpec);
  const [productSearch, setProductSearch] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const createBanner = useCreateBanner();
  const updateBanner = useUpdateBanner();
  const isLoading = createBanner.isPending || updateBanner.isPending;
  const isEditing = Boolean(banner);

  const linkedSaleId = banner?.special_id ?? seed?.special_id ?? null;
  const linkedSaleTitle =
    banner?.special?.title ?? seed?.special_title ?? null;

  const lookup = useMemo(() => {
    const resolved: BannerProduct[] = [];
    for (const raw of banner?.design?.products ?? seed?.design?.products ?? []) {
      const mapped = fromResolvedProduct(raw);
      if (mapped) resolved.push(mapped);
    }
    return buildProductLookup(pool, resolved);
  }, [pool, banner, seed]);

  const patch = (partial: Partial<BannerDesignSpec>) =>
    setSpec((prev) => ({ ...prev, ...partial }));

  const cta = spec.cta ?? EMPTY_CTA;
  const recipe = getRecipe(spec.template);
  const meta = getDesignMeta(recipe);
  const themeOptions = templateThemeOptions(spec.template);
  const defaultAccent = resolveRecipeTokens(recipe, spec.theme).accent;

  const previewSpec = useMemo<BannerDesignSpec>(() => {
    const hasDate = Boolean(startDate || endDate);
    const dates = hasDate
      ? ({ start: startDate, end: endDate } as BannerDesignDates)
      : null;
    return {
      ...spec,
      title: spec.title?.trim() ? spec.title : "Your banner headline",
      eyebrow: spec.eyebrow?.trim() || null,
      subtitle: spec.subtitle?.trim() || null,
      dates,
      cta: {
        label: cta.label?.trim() || "Shop now",
        href: cta.href?.trim() || "/products",
      },
    };
  }, [spec, startDate, endDate, cta.label, cta.href]);

  const previewProducts = useMemo(
    () => resolveDesignProducts(previewSpec, lookup),
    [previewSpec, lookup],
  );

  const selectedProducts = useMemo(
    () => resolveDesignProducts(spec, lookup),
    [spec, lookup],
  );

  const selectedIds = (spec.productIds ?? []).map(String);
  const atMax = selectedIds.length >= 7;

  const pickerResults = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return pool.slice(0, 30);
    return pool
      .filter((p) => {
        const hay = `${p.name} ${p.category ?? ""} ${p.department ?? ""}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [pool, productSearch]);

  const toggleProduct = (product: BannerProduct) => {
    setSpec((prev) => {
      const ids = (prev.productIds ?? []).map(String);
      const key = String(product.id);
      if (ids.includes(key)) {
        return {
          ...prev,
          productIds: (prev.productIds ?? []).filter(
            (id) => String(id) !== key,
          ),
        };
      }
      if (ids.length >= 7) return prev;
      return { ...prev, productIds: [...(prev.productIds ?? []), product.id] };
    });
  };

  const save = () => {
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Banner name is required");
      return;
    }
    if (!spec.title?.trim()) {
      setFormError("Headline is required");
      return;
    }
    if ((spec.productIds ?? []).length === 0) {
      setFormError("Pick at least one product");
      return;
    }
    if (!linkedSaleId && startDate && endDate && endDate < startDate) {
      setFormError("End date cannot be before the start date");
      return;
    }
    const ctaLabel = cta.label?.trim();
    const ctaHref = cta.href?.trim();
    if (!ctaLabel) {
      setFormError("Button text is required");
      return;
    }
    if (!ctaHref) {
      setFormError("Button link is required");
      return;
    }

    const customBadge =
      spec.badgeMode === "custom" && spec.badge?.value?.trim()
        ? {
            value: spec.badge.value.trim(),
            ...(spec.badge.label?.trim()
              ? { label: spec.badge.label.trim() }
              : {}),
          }
        : null;

    const design: BannerDesignSpec = {
      ...withoutProducts(spec),
      title: spec.title.trim(),
      eyebrow: spec.eyebrow?.trim() || null,
      subtitle: spec.subtitle?.trim() || null,
      badgeMode: spec.badgeMode ?? "auto",
      badge: spec.badgeMode === "custom" ? customBadge : spec.badge ?? null,
      dates:
        startDate || endDate
          ? ({ start: startDate, end: endDate } as BannerDesignDates)
          : null,
      cta: { label: ctaLabel, href: ctaHref },
      productIds: spec.productIds ?? [],
    };

    const payload = {
      name: trimmedName,
      status,
      start_date: startDate || null,
      end_date: endDate || null,
      design,
      ...(linkedSaleId ? { special_id: linkedSaleId } : {}),
    };

    const onError = (err: unknown) => {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not save the banner — please try again",
      );
    };
    const onSuccess = (res: { data: Banner }) => {
      toast.success(isEditing ? "Banner updated" : "Banner created");
      onSaved?.(res.data);
      onClose();
    };

    if (isEditing && banner) {
      updateBanner.mutate({ id: banner.id, ...payload }, { onSuccess, onError });
    } else {
      createBanner.mutate(payload, { onSuccess, onError });
    }
  };

  const footer = (
    <>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={isLoading}
          className="mr-auto px-3 py-2 text-sm text-gray-600 hover:text-gray-800 rounded-lg flex items-center gap-1.5 disabled:opacity-50"
        >
          <ArrowLeft size={14} /> Back to looks
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        disabled={isLoading}
        className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 rounded-lg disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={save}
        disabled={!name.trim() || isLoading}
        className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
      >
        {isLoading && <Loader2 size={14} className="animate-spin" />}
        <Save size={14} />
        {isEditing ? "Update" : "Create"}
      </button>
    </>
  );

  const content = (
      <div className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="banner-design-look" className="block text-sm font-medium text-gray-700">
            Banner look
          </label>
          <Select
            id="banner-design-look"
            value={spec.template}
            onChange={(value) => {
              if (value === spec.template) return;
              const template = value as BannerDesignId;
              patch({
                template,
                theme: defaultThemeFor(getRecipe(template)),
                accent: null,
                layout: undefined,
              });
            }}
            options={groupedDesigns().flatMap((group) =>
              group.designs.map((design) => ({
                value: design.id,
                label: group.name + " / " + design.name,
              })),
            )}
          />
          <p className="text-xs text-gray-500">
            Change the look anytime. Your headline, products and dates will stay.
          </p>
        </div>

        {/* Live preview at the real homepage slot proportions */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
              Preview · {meta.name}
            </span>
            <span className="text-xs text-gray-400">
              Matches the home page banner
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 shadow-inner">
            <div className="relative aspect-[1280/300] w-full">
              <BannerCanvas
                spec={previewSpec}
                products={previewProducts}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>

        {linkedSaleId && (
          <p className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-gray-600">
            This banner fronts {linkedSaleTitle ? `“${linkedSaleTitle}”` : "a discount"}.
            Its products, dates, badge and button link follow the discount
            automatically — edit the discount to change them.
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Left column: details */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="banner-design-name"
                className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
              >
                Banner name *
              </label>
              <input
                id="banner-design-name"
                placeholder="Banner name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <p className="text-[11px] text-gray-400">
                Only you see this — e.g. “Weekend fruit & veg”.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label
                  htmlFor="banner-design-status"
                  className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
                >
                  Status
                </label>
                <Select
                  id="banner-design-status"
                  value={status}
                  onChange={(v) => setStatus(v === "published" ? "published" : "draft")}
                  options={[
                    { value: "draft", label: "Draft" },
                    { value: "published", label: "Published" },
                  ]}
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="banner-design-theme"
                  className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
                >
                  Look
                </label>
                <div className="flex h-[42px] items-center rounded-xl border border-gray-200 px-3 text-sm text-gray-700">
                  {meta.name}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {linkedSaleId ? (
                <>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                    Dates
                  </span>
                  <p className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-600">
                    {startDate || endDate
                      ? `${startDate || "…"} → ${endDate || "…"} (follows the discount)`
                      : "Follows the discount dates"}
                  </p>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label
                      htmlFor="banner-design-start"
                      className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
                    >
                      Start date
                    </label>
                    <DatePicker
                      id="banner-design-start"
                      placeholder="Start date"
                      value={startDate}
                      onChange={setStartDate}
                      rangeStart={startDate}
                      rangeEnd={endDate}
                      maxDate={endDate || undefined}
                    />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="banner-design-end"
                      className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
                    >
                      End date
                    </label>
                    <DatePicker
                      id="banner-design-end"
                      placeholder="End date"
                      value={endDate}
                      onChange={setEndDate}
                      rangeStart={startDate}
                      rangeEnd={endDate}
                      minDate={startDate || undefined}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                Copy
              </label>
              <input
                placeholder="Eyebrow (small line above the headline)"
                value={spec.eyebrow ?? ""}
                onChange={(e) => patch({ eyebrow: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <input
                placeholder="Headline *"
                value={spec.title}
                onChange={(e) => patch({ title: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <input
                placeholder="Short supporting line (optional)"
                value={spec.subtitle ?? ""}
                onChange={(e) => patch({ subtitle: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="banner-design-badge-mode"
                className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
              >
                Badge
              </label>
              <Select
                id="banner-design-badge-mode"
                value={spec.badgeMode ?? "auto"}
                onChange={(v) =>
                  patch({ badgeMode: v === "custom" ? "custom" : "auto" })
                }
                options={[
                  { value: "auto", label: "Automatic — from product discounts" },
                  { value: "custom", label: "Custom badge text" },
                ]}
              />
              {(spec.badgeMode ?? "auto") === "custom" ? (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Badge text e.g. Up to 20% off"
                    value={spec.badge?.value ?? ""}
                    onChange={(e) =>
                      patch({
                        badge: {
                          value: e.target.value,
                          label: spec.badge?.label,
                        },
                      })
                    }
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                  <input
                    placeholder="Small note e.g. selected items"
                    value={spec.badge?.label ?? ""}
                    onChange={(e) =>
                      patch({
                        badge: {
                          value: spec.badge?.value ?? "",
                          label: e.target.value,
                        },
                      })
                    }
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              ) : (
                <p className="text-[11px] text-gray-400">
                  Shows the real biggest discount on the picked products — and
                  disappears when nothing is discounted.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                Button
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Button text *"
                  value={cta.label}
                  onChange={(e) => patch({ cta: { ...cta, label: e.target.value } })}
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
                <input
                  placeholder="Link e.g. /products"
                  value={cta.href}
                  disabled={Boolean(linkedSaleId)}
                  onChange={(e) => patch({ cta: { ...cta, href: e.target.value } })}
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>
              {linkedSaleId && (
                <p className="text-[11px] text-gray-400">
                  Links to the discount&rsquo;s page automatically.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setAdvancedOpen((o) => !o)}
              aria-expanded={advancedOpen}
              className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              <ChevronDown
                size={15}
                className={advancedOpen ? "rotate-180 transition-transform" : "transition-transform"}
              />
              Advanced
            </button>

            {advancedOpen && (
              <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5">
                {themeOptions.length > 1 && (
                  <div>
                    <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                      Palette
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {themeOptions.map(({ key, meta: themeMeta }) => {
                        const active = (spec.theme ?? defaultThemeFor(recipe)) === key;
                        const swatches = themeMeta?.swatches ?? meta.swatches;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => patch({ theme: key })}
                            aria-label={`Palette ${themeMeta?.name ?? key}`}
                            aria-pressed={active}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                              active
                                ? "border-primary bg-white text-primary"
                                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                            }`}
                          >
                            <span className="flex -space-x-1">
                              {swatches.map((c, i) => (
                                <span
                                  key={i}
                                  className="h-3.5 w-3.5 rounded-full border border-white"
                                  style={{ background: c }}
                                />
                              ))}
                            </span>
                            {themeMeta?.name ?? key}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="banner-design-layout"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500"
                    >
                      Product layout
                    </label>
                    <Select
                      id="banner-design-layout"
                      value={spec.layout ?? ""}
                      onChange={(v) =>
                        patch({ layout: (v || undefined) as ClusterLayout | undefined })
                      }
                      options={[
                        { value: "", label: "Automatic (recommended)" },
                        { value: "arc", label: "Arc" },
                        { value: "gallery", label: "Gallery" },
                        { value: "lineup", label: "Line-up" },
                      ]}
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                      Accent colour
                    </span>
                    <div className="flex items-center gap-2">
                      <ColorPicker
                        value={spec.accent ?? defaultAccent}
                        ariaLabel="Accent colour"
                        onChange={(hex) => patch({ accent: hex })}
                      />
                      {spec.accent && (
                        <button
                          type="button"
                          onClick={() => patch({ accent: null })}
                          className="text-xs font-medium text-gray-500 hover:text-gray-800"
                        >
                          Use template colour
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <Checkbox
                    checked={spec.showPrices !== false}
                    onChange={(e) => patch({ showPrices: e.target.checked })}
                  />
                  Show prices on the banner
                </label>
              </div>
            )}
          </div>

          {/* Right column: products */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                Products ({selectedIds.length}/7) *
              </span>
              {!linkedSaleId && (
                <span className="text-[11px] text-gray-400">
                  Photos automatically removed from background
                </span>
              )}
            </div>

            {linkedSaleId ? (
              <>
                <div className="space-y-2 rounded-xl border border-gray-200 p-3">
                  {selectedProducts.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      This discount&rsquo;s products will appear here.
                    </p>
                  ) : (
                    selectedProducts.map((p) => (
                      <div key={String(p.id)} className="flex items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.src}
                          alt=""
                          className="h-9 w-9 shrink-0 object-contain rounded-md bg-gray-50"
                        />
                        <span className="min-w-0 flex-1 truncate text-sm text-gray-800">
                          {p.name}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <p className="text-[11px] text-gray-400">
                  Products follow the discount automatically.
                </p>
              </>
            ) : (
              <>
                {selectedProducts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProducts.map((p) => (
                      <span
                        key={String(p.id)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 py-1 pl-1 pr-1.5 text-xs text-gray-700"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.src}
                          alt=""
                          className="h-5 w-5 object-contain"
                        />
                        <span className="max-w-[130px] truncate">{p.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleProduct(p)}
                          aria-label={`Remove ${p.name}`}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products to feature"
                    aria-label="Search products to feature"
                    className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>

                <div className="max-h-72 overflow-y-auto rounded-xl border border-gray-200 divide-y">
                  {pickerResults.length === 0 && (
                    <p className="px-3 py-6 text-center text-sm text-gray-400">
                      No products with photos match &ldquo;{productSearch}&rdquo;
                    </p>
                  )}
                  {pickerResults.map((p) => {
                    const selected = selectedIds.includes(String(p.id));
                    const disabled = !selected && atMax;
                    return (
                      <button
                        key={String(p.id)}
                        type="button"
                        onClick={() => toggleProduct(p)}
                        disabled={disabled}
                        aria-pressed={selected}
                        className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                          selected ? "bg-primary/5" : "hover:bg-gray-50"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.src}
                          alt=""
                          loading="lazy"
                          className="h-10 w-10 shrink-0 object-contain"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-gray-800">
                            {p.name}
                          </span>
                          <span className="block text-[11px] text-gray-400">
                            {p.category?.replace(/-/g, " ") ?? p.department ?? ""}
                            {typeof p.price === "number" && p.price > 0
                              ? ` · ${formatZar(p.price)}`
                              : ""}
                          </span>
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] font-bold ${
                            selected
                              ? "border-primary bg-primary text-white"
                              : "border-gray-300 text-transparent"
                          }`}
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                      </button>
                    );
                  })}
                </div>
                {atMax && (
                  <p className="text-[11px] text-gray-400">
                    Seven products is the most a banner can show clearly.
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {formError && (
          <p
            className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2"
            role="alert"
          >
            {formError}
          </p>
        )}
      </div>
  );

  if (embedded) {
    return (
      <>
        {content}
        <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-5 bg-white border-t border-gray-100 px-5 py-4 flex justify-end gap-2">
          {footer}
        </div>
      </>
    );
  }

  return (
    <Modal
      open
      onClose={isLoading ? () => {} : onClose}
      title={isEditing ? "Edit Banner" : "New Banner"}
      size="xl"
      footer={footer}
    >
      {content}
    </Modal>
  );
}
