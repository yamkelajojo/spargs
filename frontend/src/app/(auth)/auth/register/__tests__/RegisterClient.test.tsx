import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";

/**
 * RegisterClient — customer sign-up.
 *
 * Pinned behaviour:
 *   - the single Google option is present but decorative until credentials
 *     are configured: it raises a "coming soon" toast and never triggers
 *     any auth call (the Apple button was removed),
 *   - the "Want to deliver? Register as a Rider" paragraph is gone from this
 *     page (rider sign-up has its own entry points elsewhere),
 *   - the password field keeps the single animated reveal toggle,
 *   - the form still validates and registers normally.
 */

vi.mock("motion/react", async () => (await import("@/test/motion-mock")).default);

const toastInfo = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { info: toastInfo } }));

const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/auth/register",
}));

const auth = vi.hoisted(() => ({
  isAuthenticated: false,
  register: vi.fn(),
  checkAuth: vi.fn(),
}));
vi.mock("@/stores/auth-store", () => ({ useAuthStore: () => auth }));

import RegisterClient from "../RegisterClient";

beforeEach(() => {
  nav.push.mockReset();
  auth.isAuthenticated = false;
  auth.register.mockReset().mockResolvedValue(undefined);
  auth.checkAuth.mockReset().mockResolvedValue(undefined);
  toastInfo.mockReset();
});

afterEach(() => cleanup());

const fillForm = (dateOfBirth = "1990-01-01") => {
  fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Naledi Mokoena" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "naledi@cannacollective.club" } });
  fireEvent.change(screen.getByLabelText(/date of birth/i), { target: { value: dateOfBirth } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
  fireEvent.change(screen.getByLabelText("Confirm Password"), {
    target: { value: "password123" },
  });
};

describe("RegisterClient — decorative social options", () => {
  it("shows a single Google sign-up button above the form", () => {
    render(<RegisterClient />);

    expect(screen.getByRole("button", { name: /sign up with google/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /sign up with apple/i })).toBeNull();
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });

  it("never triggers an auth call when the social button is clicked", async () => {
    render(<RegisterClient />);

    fireEvent.click(screen.getByRole("button", { name: /sign up with google/i }));

    await waitFor(() => expect(toastInfo).toHaveBeenCalledTimes(1));
    expect(toastInfo.mock.calls[0][0]).toMatch(/google/i);
    expect(auth.register).not.toHaveBeenCalled();
  });
});

describe("RegisterClient — rider link removal", () => {
  it("no longer advertises rider registration on this page", () => {
    render(<RegisterClient />);
    expect(screen.queryByText(/register as a rider/i)).toBeNull();
    expect(screen.queryByText(/want to deliver/i)).toBeNull();
    // The customer-facing sign-in link must survive.
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/auth/login");
  });
});

describe("RegisterClient — password reveal", () => {
  it("keeps exactly one reveal toggle, with the announced pressed contract", () => {
    render(<RegisterClient />);

    const toggle = screen.getByLabelText("Show password");
    fireEvent.click(toggle);
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("text");
    expect(screen.getByLabelText("Hide password").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("RegisterClient — form behaviour", () => {
  it("rejects mismatched passwords before calling the API", async () => {
    render(<RegisterClient />);

    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "X" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "x@y.co.za" } });
    fireEvent.change(screen.getByLabelText(/date of birth/i), { target: { value: "1990-01-01" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "different" } });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("Passwords do not match.")).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it("submits the filled form to the auth store", async () => {
    render(<RegisterClient />);
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() =>
      expect(auth.register).toHaveBeenCalledWith({
        name: "Naledi Mokoena",
        email: "naledi@cannacollective.club",
        password: "password123",
        password_confirmation: "password123",
        phone: undefined,
        date_of_birth: "1990-01-01",
      }),
    );
  });

  it("refuses an under-18 date of birth before calling the API", async () => {
    render(<RegisterClient />);
    fillForm("2015-01-01");
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/at least 18 years old/i)).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it("requires a date of birth before calling the API", async () => {
    render(<RegisterClient />);
    fillForm("");
    const form = screen.getByRole("button", { name: /create account/i }).closest("form");
    fireEvent.submit(form!);

    expect(await screen.findByText(/date of birth is required/i)).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();
  });
});
