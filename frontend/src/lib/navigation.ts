export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/nxiba", label: "Nxiba" },
  { href: "/sella", label: "Sella" },
  { href: "/fuel", label: "Fuel" },
  { href: "/specials", label: "Specials" },
  { href: "/stores", label: "Stores" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export function isNavLinkActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Retail department for a route, used to pick the brand mark. Detail pages
 * inherit through their prefix; every other route returns null and keeps the
 * plain Spargs mark.
 */
const DEPARTMENT_ROUTES: ReadonlyArray<{ prefix: string; department: string }> = [
  { prefix: "/nxiba", department: "nxiba" },
  { prefix: "/sella", department: "sella" },
  { prefix: "/fuel", department: "fuel" },
  { prefix: "/express", department: "express" },
];

export function departmentForPath(pathname: string): string | null {
  const match = DEPARTMENT_ROUTES.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return match?.department ?? null;
}
