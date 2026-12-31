import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import SpecialsClientUnderTest from "../SpecialsAdminClient";

/**
 * Sale manager — the core workflow the rework exists for:
 * create a sale WITH its products (optional special prices), optionally
 * front it with a banner, in one flow. Role-scoped: developer/owner/manager.
 */

const { authState, setAuth, apiMocks } = vi.hoisted(() => {
  const authStateRef = {
    user: null as Record<string, unknown> | null,
    isAuthenticated: true,
    isLoading: false,
  };
  return {
    authState: authStateRef,
    setAuth: (user: Record<string, unknown> | null) => {
      authStateRef.user = user;
      authStateRef.isAuthenticated = !!user;
    },
    apiMocks: {
      getDiscountSettings: vi.fn().mockResolvedValue({ data: { max_discount_percent: 70 } }),
      updateDiscountSettings: vi.fn(),
      getAdminSpecials: vi.fn(),
      getAdminSpecial: vi.fn(),
      createAdminSpecial: vi.fn(),
      updateAdminSpecial: vi.fn(),
      deleteAdminSpecial: vi.fn(),
      syncSaleProducts: vi.fn(),
      getStores: vi.fn(),
      getAllProducts: vi.fn(),
      createBanner: vi.fn(),
      removeBannerFromSale: vi.fn(),
      // not used by this component — keep the object complete
      getMessages: vi.fn(),
      getAdminHealth: vi.fn(),
    },
  };
});

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector?: (s: unknown) => unknown) =>
    selector ? selector(authState as never) : authState,
}));

vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {
    constructor(
      message: string,
      public readonly status: number,
      public readonly payload?: unknown,
    ) {
      super(message);
    }
  },
  api: apiMocks,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const DUBAI = {
  id: 1,
  name: "Durban Central",
  slug: "durban-central",
  address: "1 Beach Rd",
  city: "Durban",
  phone: "031-000-0000",
  email: null,
  latitude: -29.9,
  longitude: 31.05,
  delivery_radius_km: 10,
  trading_hours: {},
  logo: null,
  image: null,
  is_active: true,
};

const CATALOG = [
  {
    id: 10,
    category_id: 1,
    name: "Spring Mix",
    slug: "spring-mix",
    description: null,
    image: null,
    images: null,
    unit: "500g",
    price: 45,
    sale_price: null,
    tags: null,
    is_featured: false,
  },
  {
    id: 11,
    category_id: 1,
    name: "Wild Honey",
    slug: "wild-honey",
    description: null,
    image: null,
    images: null,
    unit: "250ml",
    price: 30,
    sale_price: null,
    tags: null,
    is_featured: false,
  },
];

const SALE = {
  id: 1,
  title: "Spring Freshness",
  slug: "spring-freshness",
  description: "Fresh pick of the season",
  banner_image: null,
  start_date: "2026-09-01T00:00:00Z",
  end_date: "2027-09-30T23:59:59Z",
  is_active: true,
  store_id: 1,
  store: DUBAI,
  banner: null,
  products: [{ ...CATALOG[0], special_price: 39.99 }, { ...CATALOG[1] }],
};

const SALE_WITH_BANNER = {
  ...SALE,
  id: 3,
  title: "Winter Warmers",
  slug: "winter-warmers",
  banner: { id: 7, name: "Winter Banner", special_id: 3 },
};

const OWNER = {
  id: 2,
  name: "Thandi Owner",
  email: "owner@x.co.za",
  role: "store_owner",
  store: DUBAI,
};

const DEV = {
  id: 1,
  name: "Dev User",
  email: "dev@x.co.za",
  role: "developer",
};

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  setAuth(null);
  apiMocks.getAdminSpecials.mockResolvedValue({ data: [SALE] });
  apiMocks.getAdminSpecial.mockResolvedValue({ data: SALE });
  apiMocks.getStores.mockResolvedValue({ data: [DUBAI] });
  apiMocks.getAllProducts.mockResolvedValue(CATALOG);
  // Echo the submitted payload back (as the API does) so slug/title match
  apiMocks.createAdminSpecial.mockImplementation(
    async (payload: Record<string, unknown>) => ({
      data: { ...SALE, id: 2, ...payload },
    }),
  );
  apiMocks.updateAdminSpecial.mockImplementation(
    async (id: number, payload: Record<string, unknown>) => ({
      data: { ...SALE, id, ...payload },
    }),
  );
  apiMocks.syncSaleProducts.mockImplementation(
    async (id: number, products: unknown[]) => ({
      data: { ...SALE, id, products: [] },
    }),
  );
  apiMocks.createBanner.mockResolvedValue({ data: { id: 9 } });
});

// ================= Gating =================

describe("gating", () => {
  it("blocks roles that cannot manage sales", async () => {
    setAuth({
      id: 7,
      name: "Customer Cara",
      email: "cara@x.co.za",
      role: "customer",
    });
    renderWithProviders(<SpecialsClientUnderTest />);
    expect(await screen.findByText("Discounts access only")).toBeInTheDocument();
    expect(apiMocks.getAdminSpecials).not.toHaveBeenCalled();
  });
});

// ================= List =================

describe("list", () => {
  it("derives the Live status from the date window and shows the sale meta", async () => {
    setAuth(OWNER);
    renderWithProviders(<SpecialsClientUnderTest />);

    expect(await screen.findByText("Spring Freshness")).toBeInTheDocument();
    // Status is derived from is_active + the date window (a past window would say Expired)
    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(screen.getByText(/2 products/)).toBeInTheDocument();
  });

  it("derives Expired for a sale whose window has passed", async () => {
    setAuth(OWNER);
    apiMocks.getAdminSpecials.mockResolvedValue({
      data: [
        {
          ...SALE,
          start_date: "2026-08-01T00:00:00Z",
          end_date: "2026-08-31T23:59:59Z",
        },
      ],
    });
    renderWithProviders(<SpecialsClientUnderTest />);
    expect(await screen.findByText("Spring Freshness")).toBeInTheDocument();
    expect(screen.getByText("Expired")).toBeInTheDocument();
  });

  it("shows an empty state with a way in when there are no sales", async () => {
    setAuth(OWNER);
    apiMocks.getAdminSpecials.mockResolvedValue({ data: [] });
    renderWithProviders(<SpecialsClientUnderTest />);
    expect(await screen.findByText("No discounts yet")).toBeInTheDocument();
    // The primary action is persistent (header) and repeated in the empty state
    expect(screen.getAllByRole("button", { name: "New discount" }).length).toBe(2);
  });
});

// ================= Create =================

describe("create", () => {
  it("validates before touching the API", async () => {
    setAuth(OWNER);
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));

    // The editor is a full page view (the list is replaced, not covered by a dialog)
    await screen.findByRole("heading", { name: "New discount" });
    expect(
      screen.getByRole("button", { name: "Back to discounts" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));
    expect(await screen.findByText("Title is required")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Autumn Sale" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));
    expect(
      await screen.findByText("Start date is required"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-07" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));
    expect(
      await screen.findByText("End date must be after the start date"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-07" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));
    expect(
      await screen.findByText(/A discount needs at least one product/),
    ).toBeInTheDocument();

    expect(apiMocks.createAdminSpecial).not.toHaveBeenCalled();
  });

  it("creates the sale, syncs its products (special price optional), and closes", async () => {
    setAuth(OWNER);
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));
    await screen.findByRole("heading", { name: "New discount" });

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Autumn Sale" },
    });
    // The slug is the system's job now: no field is shown to the operator.
    expect(screen.queryByLabelText("Slug")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-07" },
    });

    // Select both products; give the first one a special price, leave the second at its own price.
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Spring Mix in the discount" }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: /Special price for Spring Mix/ }),
      { target: { value: "39.99" } },
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Wild Honey in the discount" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));

    await waitFor(() =>
      expect(apiMocks.createAdminSpecial).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.createAdminSpecial).toHaveBeenCalledWith({
      title: "Autumn Sale",
      description: null,
      start_date: "2026-10-01",
      end_date: "2026-10-07",
      is_active: true,
    });

    await waitFor(() =>
      expect(apiMocks.syncSaleProducts).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.syncSaleProducts).toHaveBeenCalledWith(2, [
      { product_id: 10, special_price: 39.99 },
      { product_id: 11 },
    ]);

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Discount created"),
    );
  });

  it("retries a failed product sync by updating the sale it already created", async () => {
    setAuth(OWNER);
    apiMocks.syncSaleProducts
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce({ data: { ...SALE, id: 2, products: [] } });
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));
    await screen.findByRole("heading", { name: "New discount" });

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Autumn Sale" },
    });
    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-07" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Spring Mix in the discount" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));

    // The sale itself was persisted; only the product sync failed.
    expect(
      await screen.findByText(/discount was saved, but its products could not be updated/i),
    ).toBeInTheDocument();
    expect(apiMocks.createAdminSpecial).toHaveBeenCalledTimes(1);

    // Retry updates that sale instead of creating a second one.
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(apiMocks.syncSaleProducts).toHaveBeenCalledTimes(2),
    );
    expect(apiMocks.updateAdminSpecial).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ title: "Autumn Sale" }),
    );
    expect(apiMocks.createAdminSpecial).toHaveBeenCalledTimes(1);
  });

  it("links a banner to the sale with the sale page as CTA", async () => {
    setAuth(OWNER);
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));
    await screen.findByRole("heading", { name: "New discount" });

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Autumn Sale" },
    });
    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-07" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Spring Mix in the discount" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "This sale needs a home-page banner",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));

    await waitFor(() =>
      expect(apiMocks.createAdminSpecial).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.createBanner).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Discount saved. Create a banner for it now?"),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Create a banner for this sale" }),
    );
    expect(await screen.findByLabelText("Banner name *")).toBeInTheDocument();
    expect(apiMocks.createBanner).not.toHaveBeenCalled();
  });

  it("creates a chain-wide sale for owners without a store selector", async () => {
    setAuth(OWNER);
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));
    await screen.findByRole("heading", { name: "New discount" });

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Autumn Sale" },
    });
    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-07" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Spring Mix in the discount" }),
    );

    expect(screen.getByText("This sale applies to all SPARGS stores.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Store")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));
    await waitFor(() =>
      expect(apiMocks.createAdminSpecial).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.createAdminSpecial.mock.calls[0][0]).not.toHaveProperty(
      "store_id",
    );
  });
});

// ================= Developer =================

describe("developer", () => {
  it("creates a chain-wide sale without a store selector", async () => {
    setAuth(DEV);
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));
    await screen.findByRole("heading", { name: "New discount" });

    expect(screen.getByText("This sale applies to all SPARGS stores.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Store")).toBeNull();

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Chain Sale" },
    });
    fireEvent.change(screen.getByLabelText("Start date *"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("End date *"), {
      target: { value: "2026-10-07" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Spring Mix in the discount" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Create discount" }));
    await waitFor(() =>
      expect(apiMocks.createAdminSpecial).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.createAdminSpecial.mock.calls[0][0]).not.toHaveProperty("store_id");
  });
});

// ================= Selected pills & ordering =================

describe("selected products", () => {
  it("shows a pill with the product image and moves the selected product to the top of the picker", async () => {
    setAuth(OWNER);
    apiMocks.getAllProducts.mockResolvedValue([
      {
        ...CATALOG[0],
        id: 901,
        image: "http://localhost:8000/products/grocery/spring-mix.jpg",
      },
      {
        ...CATALOG[1],
        id: 902,
        image: "http://localhost:8000/products/grocery/wild-honey.jpg",
      },
    ]);
    renderWithProviders(<SpecialsClientUnderTest />);
    fireEvent.click(await screen.findByRole("button", { name: "New discount" }));
    await screen.findByRole("heading", { name: "New discount" });

    // Select the second product (Wild Honey) — it must move above Spring Mix.
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Wild Honey in the discount" }),
    );

    // Pill renders the same-origin catalogue image (mediaUrl normalises the API origin).
    const pill = screen.getByRole("button", { name: "Remove Wild Honey" }).closest("span");
    expect(pill).not.toBeNull();
    const img = (pill as HTMLElement).querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe("/products/grocery/wild-honey.jpg");

    // Selected item is sorted above the unselected item in the picker.
    const checkboxes = screen.getAllByRole("checkbox", {
      name: /Include .* in the discount/,
    });
    expect(checkboxes[0]).toHaveAccessibleName("Include Wild Honey in the discount");
    expect(checkboxes[1]).toHaveAccessibleName("Include Spring Mix in the discount");
  });
});

// ================= Edit & delete =================

describe("edit & delete", () => {
  it("prefills from the sale detail and syncs the reduced product list on save", async () => {
    setAuth(DEV);
    renderWithProviders(<SpecialsClientUnderTest />);
    await screen.findByText("Spring Freshness");

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Spring Freshness" }),
    );
    await screen.findByRole("heading", {
      name: /Edit discount — Spring Freshness/,
    });

    // Prefilled, including the stored special price
    expect(screen.getByLabelText("Title *")).toHaveValue("Spring Freshness");
    const springPrice = screen.getByRole("textbox", {
      name: /Special price for Spring Mix/,
    });
    expect(springPrice).toHaveValue("39.99");

    // Remove Wild Honey from the sale (it had no special price of its own)
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Include Wild Honey in the discount" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(apiMocks.updateAdminSpecial).toHaveBeenCalledTimes(1),
    );
    await waitFor(() =>
      expect(apiMocks.syncSaleProducts).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.syncSaleProducts).toHaveBeenCalledWith(1, [
      { product_id: 10, special_price: 39.99 },
    ]);
  });

  it("opens edit mode when the stored special price is a decimal string", async () => {
    setAuth(DEV);
    apiMocks.getAdminSpecial.mockResolvedValue({
      data: {
        ...SALE,
        products: [{ ...CATALOG[0], special_price: "39.99" }],
      },
    });

    renderWithProviders(<SpecialsClientUnderTest />);
    await screen.findByText("Spring Freshness");

    fireEvent.click(
      screen.getByRole("button", { name: "Edit Spring Freshness" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: /Edit discount — Spring Freshness/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /Special price for Spring Mix/ }),
    ).toHaveValue("39.99");
  });

  it("confirms before deleting and reports the result", async () => {
    setAuth(DEV);
    apiMocks.deleteAdminSpecial.mockResolvedValue({ message: "Deleted" });
    renderWithProviders(<SpecialsClientUnderTest />);
    await screen.findByText("Spring Freshness");

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Spring Freshness" }),
    );
    const confirm = await screen.findByRole("dialog", {
      name: "Delete this discount?",
    });
    expect(within(confirm).getByText(/Delete this discount\?/)).toBeInTheDocument();

    fireEvent.click(
      within(confirm).getByRole("button", { name: "Delete discount" }),
    );
    await waitFor(() =>
      expect(apiMocks.deleteAdminSpecial).toHaveBeenCalledWith(1),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Discount deleted"),
    );
  });
});

// ================= Banner editing =================

describe("banner editing", () => {
  const enterEditor = async (sale: {
    id: number
    title: string
    slug: string
    banner: { id: number; name: string; special_id: number } | null
  }) => {
    setAuth(OWNER);
    apiMocks.getAdminSpecials.mockResolvedValue({ data: [sale] });
    apiMocks.getAdminSpecial.mockResolvedValue({ data: sale });
    renderWithProviders(<SpecialsClientUnderTest />);
    await screen.findByText(sale.title);
    fireEvent.click(screen.getByRole("button", { name: `Edit ${sale.title}` }));
    await screen.findByRole("heading", {
      name: new RegExp(`Edit discount — ${sale.title}`),
    });
  };

  it("shows the linked banner, edit link and remove action — not the creation checkbox", async () => {
    await enterEditor(SALE_WITH_BANNER);

    expect(screen.getByText("Banner created")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Edit “Winter Banner”/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Remove banner/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("This sale needs a home-page banner"),
    ).not.toBeInTheDocument();
  });

  it("editing sale details keeps the banner linked and does not touch the banner API", async () => {
    await enterEditor(SALE_WITH_BANNER);

    fireEvent.change(screen.getByLabelText("Title *"), {
      target: { value: "Winter Warmers 2026" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(apiMocks.updateAdminSpecial).toHaveBeenCalledTimes(1),
    );
    await waitFor(() =>
      expect(apiMocks.syncSaleProducts).toHaveBeenCalledTimes(1),
    );
    expect(apiMocks.removeBannerFromSale).not.toHaveBeenCalled();
    expect(apiMocks.createBanner).not.toHaveBeenCalled();
  });

  it("cancelling the confirmation preserves the banner and calls nothing", async () => {
    await enterEditor(SALE_WITH_BANNER);

    fireEvent.click(screen.getByRole("button", { name: /Remove banner/ }));
    const confirm = await screen.findByRole("dialog", {
      name: "Remove banner from this discount?",
    });
    fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));

    expect(apiMocks.removeBannerFromSale).not.toHaveBeenCalled();
    expect(screen.getByText("Banner created")).toBeInTheDocument();
  });

  it("removing the banner calls the remove-banner API after confirmation and reports success", async () => {
    apiMocks.removeBannerFromSale.mockResolvedValue({
      message: "Banner removed from sale",
      banner_id: 7,
    });
    await enterEditor(SALE_WITH_BANNER);

    fireEvent.click(screen.getByRole("button", { name: /Remove banner/ }));
    const confirm = await screen.findByRole("dialog", {
      name: "Remove banner from this discount?",
    });
    fireEvent.click(
      within(confirm).getByRole("button", { name: "Remove banner" }),
    );
    await waitFor(() =>
      expect(apiMocks.removeBannerFromSale).toHaveBeenCalledWith(3),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Banner removed from sale"),
    );
  });

  it("an API error preserves the banner and shows useful feedback", async () => {
    apiMocks.removeBannerFromSale.mockRejectedValue(
      new Error("Could not unlink the banner"),
    );
    await enterEditor(SALE_WITH_BANNER);

    fireEvent.click(screen.getByRole("button", { name: /Remove banner/ }));
    const confirm = await screen.findByRole("dialog", {
      name: "Remove banner from this discount?",
    });
    fireEvent.click(
      within(confirm).getByRole("button", { name: "Remove banner" }),
    );
    await waitFor(() =>
      expect(apiMocks.removeBannerFromSale).toHaveBeenCalledWith(3),
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Could not unlink the banner"),
    );
    // The linked banner state is preserved: still shows "Banner created".
    expect(screen.getByText("Banner created")).toBeInTheDocument();
  });

  it("a sale without a banner shows the creation checkbox, not the remove action", async () => {
    const saleNoBanner = { ...SALE_WITH_BANNER, banner: null };
    await enterEditor(saleNoBanner);

    expect(screen.getByLabelText("This sale needs a home-page banner")).toBeInTheDocument();
    expect(screen.queryByText("Banner created")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove banner/ })).not.toBeInTheDocument();
  });
});
