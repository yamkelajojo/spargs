export const navLinks = [

  { href: "/", label: "Home" },

  { href: "/products", label: "Products" },

  { href: "/sella", label: "Sella" },

  { href: "/nxiba", label: "Nxiba" },

  { href: "/specials", label: "Special" },

  { href: "/fuel", label: "Fuel" },

  { href: "/contact", label: "Contact" },

] as const;



export function isNavLinkActive(pathname: string, href: string): boolean {

  if (href === "/") return pathname === "/";

  return pathname === href || pathname.startsWith(`${href}/`);

}



const DEPARTMENT_ROUTES = [

  { prefix: "/nxiba", department: "nxiba" },

  { prefix: "/sella", department: "sella" },

  { prefix: "/fuel", department: "fuel" },

];



export function departmentForPath(pathname: string): string | null {

  return DEPARTMENT_ROUTES.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.department ?? null;

}

