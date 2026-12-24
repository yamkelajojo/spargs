import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import RidersClient from "../RidersClient";

/**
 * Manager-facing rider roster. Store staff (not just developers) manage their
 * store's riders: approve applicants, suspend/unsuspend, and open the detail
 * drawer with contact, last-known location and paginated history.
 *
 * The rider payload is also the backend's numeric contract: decimal casts
 * arrive as STRINGS ("4.70", "10.00") while the TS types claim number, so the
 * formatters must coerce.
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
      getAdminRiders: vi.fn(),
      getAdminRider: vi.fn(),
      updateAdminRider: vi.fn(),
      approveAdminRider: vi.fn(),
      suspendAdminRider: vi.fn(),
      unsuspendAdminRider: vi.fn(),
      getStores: vi.fn(),
    },
  };
});

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector?: (s: unknown) => unknown) =>
    selector ? selector(authState as never) : authState,
}));

vi.mock("@/lib/api", () => ({
  ApiError: class ApiError extends Error {
    constructor(message: string, public readonly status: number) {
      super(message);
    }
  },
  api: apiMocks,
}));

vi.mock("@/components/MapContainer", () => ({
  default: () => <div data-testid="rider-map" />,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const RIDER = {
  id: 5,
  user_id: 3,
  store_id: 1,
  is_available: true,
  vehicle_type: "motorbike",
  max_radius_km: "10.00",
  total_deliveries: 45,
  average_rating: "4.70",
  xp: 340,
  level: 17,
  is_approved: true,
  is_suspended: false,
  approved_at: "2026-12-01T10:00:00Z",
  suspended_at: null,
  user: { id: 3, name: "Sipho Rider", email: "sipho@spargs.co.za", phone: "+27 76 111 2222", role: "rider" },
  store: { id: 1, name: "Durban Central", slug: "durban-central" },
};

const PENDING_RIDER = {
  ...RIDER,
  id: 6,
  is_approved: false,
  approved_at: null,
  average_rating: null,
  total_deliveries: 0,
  user: { id: 9, name: "New Rider", email: "new@spargs.co.za", phone: null, role: "rider" },
};

const SUSPENDED_RIDER = {
  ...RIDER,
  id: 7,
  average_rating: "3.20",
  total_deliveries: 5,
  xp: 20,
  level: 2,
  is_suspended: true,
  suspended_at: "2026-12-05T08:00:00Z",
  user: { id: 10, name: "Paused Rider", email: "paused@spargs.co.za", phone: null, role: "rider" },
};

const STORE = { id: 1, name: "Durban Central", slug: "durban-central" };
const MANAGER = { id: 2, name: "Manager", email: "m@spargs.co.za", role: "store_manager" };
const DEVELOPER = { id: 1, name: "Dev User", email: "dev@spargs.co.za", role: "developer" };

const HISTORY_ORDER = {
  id: 77,
  order_number: "ORD-0077",
  status: "delivered",
  total: 120.5,
  created_at: "2026-12-10T12:00:00Z",
  items: [],
};

function renderClient() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RidersClient />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  setAuth(MANAGER);
  apiMocks.getAdminRiders.mockResolvedValue({ data: [RIDER, PENDING_RIDER, SUSPENDED_RIDER] });
  apiMocks.getStores.mockResolvedValue({ data: [STORE] });
  apiMocks.updateAdminRider.mockResolvedValue({ data: RIDER });
  apiMocks.approveAdminRider.mockResolvedValue({ data: RIDER });
  apiMocks.suspendAdminRider.mockResolvedValue({ data: RIDER });
  apiMocks.unsuspendAdminRider.mockResolvedValue({ data: RIDER });
  apiMocks.getAdminRider.mockResolvedValue({
    data: {
      ...RIDER,
      active_deliveries: [],
      history: { data: [HISTORY_ORDER], current_page: 1, last_page: 1, per_page: 20, total: 1 },
      last_location: { latitude: "-29.8600000", longitude: "31.0300000", accuracy: "5.00", recorded_at: new Date(Date.now() - 3 * 60000).toISOString() },
    },
  });
});

describe("RidersClient — manager access", () => {
  it("lets a store manager see their store's roster", async () => {
    renderClient();

    expect(await screen.findByText("Sipho Rider")).toBeInTheDocument();
    expect(screen.queryByText("Staff only")).not.toBeInTheDocument();
  });

  it("restricts non-staff roles", async () => {
    setAuth({ id: 4, name: "Customer", email: "c@x.co.za", role: "customer" });

    renderClient();

    expect(await screen.findByText("Staff only")).toBeInTheDocument();
    expect(apiMocks.getAdminRiders).not.toHaveBeenCalled();
  });

  it("filters the roster by status on the server", async () => {
    renderClient();
    await screen.findByText("Sipho Rider");

    fireEvent.click(screen.getByRole("tab", { name: "Pending" }));

    await waitFor(() => expect(apiMocks.getAdminRiders).toHaveBeenLastCalledWith({ status: "pending" }));
  });
});

describe("RidersClient — rider lifecycle actions", () => {
  it("approves a pending rider", async () => {
    renderClient();
    await screen.findByText("New Rider");

    fireEvent.click(screen.getByRole("button", { name: "Approve New Rider" }));

    await waitFor(() => expect(apiMocks.approveAdminRider).toHaveBeenCalledWith(6));
  });

  it("suspends an active rider and unsuspends a suspended one", async () => {
    renderClient();
    await screen.findByText("Sipho Rider");

    fireEvent.click(screen.getByRole("button", { name: "Suspend Sipho Rider" }));
    const suspendDialog = await screen.findByRole("dialog", { name: "Suspend rider" });
    fireEvent.click(within(suspendDialog).getByRole("button", { name: "Suspend" }));
    await waitFor(() => expect(apiMocks.suspendAdminRider).toHaveBeenCalledWith(5));

    fireEvent.click(screen.getByRole("button", { name: "Unsuspend Paused Rider" }));
    const unsuspendDialog = await screen.findByRole("dialog", { name: "Unsuspend rider" });
    fireEvent.click(within(unsuspendDialog).getByRole("button", { name: "Unsuspend" }));
    await waitFor(() => expect(apiMocks.unsuspendAdminRider).toHaveBeenCalledWith(7));
  });

  it("formats decimal-string ratings instead of crashing", async () => {
    renderClient();

    expect(await screen.findByText("Sipho Rider")).toBeInTheDocument();
    expect(screen.getByText("4.7")).toBeInTheDocument();
    expect(screen.getByText("45 deliveries")).toBeInTheDocument();
  });
});

describe("RidersClient — detail drawer", () => {
  it("shows contact links, last-known location age and history", async () => {
    renderClient();
    await screen.findByText("Sipho Rider");

    fireEvent.click(screen.getByRole("button", { name: "View Sipho Rider" }));

    const dialog = await screen.findByRole("dialog", { name: "Rider details" });
    expect(await within(dialog).findByText("sipho@spargs.co.za")).toBeInTheDocument();
    expect(within(dialog).getByText("+27 76 111 2222")).toBeInTheDocument();
    expect(within(dialog).getByText(/Last seen 3 min ago/)).toBeInTheDocument();
    expect(within(dialog).getByText("ORD-0077")).toBeInTheDocument();
    expect(apiMocks.getAdminRider).toHaveBeenCalledWith(5, undefined);
  });
});

describe("RidersClient — editing", () => {
  it("submits numeric radius and the selected store", async () => {
    setAuth(DEVELOPER);
    renderClient();
    await screen.findByText("Sipho Rider");

    fireEvent.click(screen.getByRole("button", { name: "Edit Sipho Rider" }));
    expect(await screen.findByText("Edit Rider — Sipho Rider")).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue("10.00"), { target: { value: "15" } });
    fireEvent.click(screen.getByRole("combobox", { name: "Vehicle type" }));
    fireEvent.click(await screen.findByRole("option", { name: "Vehicle" }));
    fireEvent.click(screen.getByRole("button", { name: /Update/i }));

    await waitFor(() =>
      expect(apiMocks.updateAdminRider).toHaveBeenCalledWith(5, {
        store_id: 1,
        vehicle_type: "vehicle",
        license_plate: null,
        max_radius_km: 15,
      }),
    );
  });

  it("reports a failed update without closing the editor", async () => {
    apiMocks.updateAdminRider.mockRejectedValue(new Error("Store not linked"));

    renderClient();
    await screen.findByText("Sipho Rider");

    fireEvent.click(screen.getByRole("button", { name: "Edit Sipho Rider" }));
    fireEvent.click(await screen.findByRole("button", { name: /Update/i }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Store not linked"));
    expect(screen.getByText("Edit Rider — Sipho Rider")).toBeInTheDocument();
  });
});
