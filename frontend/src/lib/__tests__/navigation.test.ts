import { describe, it, expect } from "vitest";

import { departmentForPath, isNavLinkActive, navLinks } from "@/lib/navigation";



describe("navLinks", () => {

  it("keeps the public header tabs in the requested order", () => {

    expect(navLinks.map((link) => link.label)).toEqual(["Home", "Products", "Sella", "Nxiba", "Special", "Fuel", "Contact"]);

  });

});



describe("isNavLinkActive", () => {

  it("marks the home link active only on the exact home path", () => {

    expect(isNavLinkActive("/", "/")).toBe(true);

    expect(isNavLinkActive("/products", "/")).toBe(false);

    expect(isNavLinkActive("/products/banting-revolution", "/")).toBe(false);

  });



  it("marks a section link active on its exact path", () => {

    expect(isNavLinkActive("/products", "/products")).toBe(true);

    expect(isNavLinkActive("/contact", "/contact")).toBe(true);

  });



  it("marks a section link active on nested paths beneath it", () => {

    expect(

      isNavLinkActive("/products/banting-revolution-lime", "/products"),

    ).toBe(true);

    expect(isNavLinkActive("/specials/winter", "/specials")).toBe(true);

    expect(isNavLinkActive("/stores/durban-central", "/stores")).toBe(true);

  });



  it("does not mark a link active for a sibling or unrelated path", () => {

    expect(isNavLinkActive("/specialss", "/specials")).toBe(false);

    expect(isNavLinkActive("/specials", "/products")).toBe(false);

    expect(isNavLinkActive("/", "/contact")).toBe(false);

  });

});



describe("departmentForPath", () => {

  it("maps department routes and their detail pages", () => {

    expect(departmentForPath("/nxiba")).toBe("nxiba");

    expect(departmentForPath("/nxiba/linen-shirt")).toBe("nxiba");

    expect(departmentForPath("/sella")).toBe("sella");

    expect(departmentForPath("/sella/carling-black-label")).toBe("sella");

    expect(departmentForPath("/fuel")).toBe("fuel");

  });



  it("does not match a sibling route that merely shares a prefix", () => {

    expect(departmentForPath("/nixba")).toBeNull();

    expect(departmentForPath("/fuelling")).toBeNull();

  });



  it("keeps every non-department route on the plain mark", () => {

    for (const pathname of ["/", "/products", "/cart", "/checkout", "/account/profile", "/admin/dashboard", "/rider/dashboard"]) {

      expect(departmentForPath(pathname), pathname).toBeNull();

    }

  });

});

