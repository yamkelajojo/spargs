// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.
export const brandTokens = {
  name: "Spargs",
  colors: {
    primary: "#00468B",
    midnight: "#002B5C",
    orange: "#F37021",
    orangeHighlight: "#FF8538",
    white: "#FFFFFF",
    ink: "#000000",
    disabled: "#94A3B8",
    paper: "#F8FAFC",
    darkSurface: "#0A1628",
    powder: "#EDF4FB",
    paleBlue: "#DDEAF6",
    mist: "#A8C5DF",
    success: "#0D9488",
    warning: "#B45309",
    successBright: "#10B981",
    error: "#DC2626",
  },
  /**
   * Translucent surface recipes. Use these instead of inventing one-off
   * `bg-white/70 backdrop-blur` combinations so overlays, headers and badges
   * read as the same material everywhere.
   */
  glass: {
    light: {
      background: "rgba(255, 255, 255, 0.68)",
      backdropFilter: "blur(20px) saturate(180%)",
      border: "1px solid rgba(255, 255, 255, 0.85)",
      boxShadow: "0 20px 40px -15px rgba(0, 43, 92, 0.18)",
    },
    dark: {
      background: "rgba(0, 43, 92, 0.62)",
      backdropFilter: "blur(24px) saturate(190%)",
      border: "1px solid rgba(255, 255, 255, 0.16)",
      boxShadow: "0 0 24px rgba(243, 112, 33, 0.18)",
    },
    acrylicOrange: {
      background: "rgba(243, 112, 33, 0.2)",
      border: "1px solid rgba(255, 133, 56, 0.8)",
    },
  },
  /**
   * Minimum clear space around the mark, as a fraction of the mark's own
   * width. Nothing (text, edge, another icon) enters this zone.
   */
  safeZones: {
    primaryStacked: 0.16,
    horizontalLockup: 0.12,
    monogram: 0.18,
    appIcon: 0.14,
  },
} as const;

export type SpargsTheme =
  | "full-color"
  | "dark-surface"
  | "glass-light"
  | "glass-dark"
  | "mono-white"
  | "mono-navy"
  | "mono-black"
  | "ghost-watermark";

export type SpargsVariant =
  | "primary-stacked"
  | "horizontal-lockup"
  | "horizontal-compact"
  | "monogram-mark"
  | "monogram-solid-s"
  | "wordmark-only"
  | "glass-badge-square"
  | "glass-badge-circle"
  | "sub-brand-lockup";

export const themeColors: Record<SpargsTheme, { primary: string; accent: string; opacity?: number }> = {
  "full-color": { primary: brandTokens.colors.primary, accent: brandTokens.colors.orange },
  "dark-surface": { primary: brandTokens.colors.white, accent: brandTokens.colors.orange },
  "glass-light": { primary: brandTokens.colors.primary, accent: brandTokens.colors.orange },
  "glass-dark": { primary: brandTokens.colors.white, accent: brandTokens.colors.orangeHighlight },
  "mono-white": { primary: brandTokens.colors.white, accent: brandTokens.colors.white },
  "mono-navy": { primary: brandTokens.colors.primary, accent: brandTokens.colors.primary },
  "mono-black": { primary: brandTokens.colors.ink, accent: brandTokens.colors.ink },
  "ghost-watermark": { primary: brandTokens.colors.primary, accent: brandTokens.colors.primary, opacity: 0.055 },
};

export const variantLabels: Record<SpargsVariant, string> = {
  "primary-stacked": "Primary stacked",
  "horizontal-lockup": "Horizontal lockup",
  "horizontal-compact": "Compact header",
  "monogram-mark": "Monogram + bars",
  "monogram-solid-s": "Solid monogram",
  "wordmark-only": "Wordmark only",
  "glass-badge-square": "Glass badge · square",
  "glass-badge-circle": "Glass badge · circle",
  "sub-brand-lockup": "Sub-brand lockup",
};

/**
 * Section 10.1 Mandate — The Tone Map
 * Every async state across Groceries, Nxiba, Fuel, Express, and Cart derives its copy here.
 */
export type RetailContextKey = "groceries" | "nxiba" | "fuel" | "express" | "cart" | "orders";

export const toneMap = {
  loading: {
    groceries: {
      title: "Fetching your groceries…",
      subtitle: "Checking fresh Kokstad aisles and daily specials.",
    },
    nxiba: {
      title: "Fetching Nxiba catalog…",
      subtitle: "Pressing the latest Eastern Cape seasonal pieces.",
    },
    fuel: {
      title: "Connecting to Spargs Fuel…",
      subtitle: "Fetching today's forecourt prices and station details.",
    },
    express: {
      title: "Loading 24h Express counter…",
      subtitle: "Warming hot bakery & late-night essentials.",
    },
    cart: {
      title: "Verifying your Spargs basket…",
      subtitle: "Locking in your specials and delivery slot.",
    },
    orders: {
      title: "Fetching your order history…",
      subtitle: "Pulling receipts across Supermarket, Fuel & Nxiba.",
    },
  },
  error: {
    groceries: {
      title: "Something went wrong on our end.",
      subtitle: "Your cart is safe—try refreshing the grocery aisle.",
      cta: "Try again",
    },
    nxiba: {
      title: "We couldn't load the Nxiba rail right now.",
      subtitle: "Your wishlist and sizes are safely saved—let's retry.",
      cta: "Reload Nxiba",
    },
    fuel: {
      title: "Fuel prices are unavailable right now.",
      subtitle: "Check the forecourt board or try again soon.",
      cta: "Try again",
    },
    express: {
      title: "24h Express menu timed out.",
      subtitle: "Our stores are open and trading as normal—try again.",
      cta: "Retry Express",
    },
    cart: {
      title: "Payment couldn't be verified just now.",
      subtitle: "Your cart is safe and you were not charged—try again.",
      cta: "Retry checkout",
    },
    orders: {
      title: "Couldn't fetch past receipts.",
      subtitle: "Your Spargs account is intact—give it another try.",
      cta: "Retry orders",
    },
  },
  empty: {
    groceries: {
      title: "No items match your search.",
      subtitle: "Try browsing our Kokstad weekly specials or fresh produce.",
      cta: "Browse Specials",
    },
    nxiba: {
      title: "Your Nxiba rail is empty.",
      subtitle: "Explore tailored linens, knitwear, and everyday essentials.",
      cta: "Explore Nxiba",
    },
    fuel: {
      title: "No fuel prices published yet.",
      subtitle: "Check the forecourt board or order Express items for the pump.",
      cta: "Shop Express",
    },
    express: {
      title: "No express items match that filter.",
      subtitle: "View all 24-hour hot snacks, coffee, and essentials.",
      cta: "Show All 24h Items",
    },
    cart: {
      title: "Your cart is empty. Let's fix that.",
      subtitle: "Add fresh groceries, Nxiba apparel, or 24h Express items.",
      cta: "Browse Specials",
    },
    orders: {
      title: "No orders yet with Spargs.",
      subtitle: "Once you check out, every receipt appears right here.",
      cta: "Start Shopping",
    },
  },
  success: {
    groceries: {
      title: "Done! Your grocery order is confirmed.",
      subtitle: "Our Kokstad packers are selecting your freshest produce.",
    },
    nxiba: {
      title: "Done! Your Nxiba pieces are reserved.",
      subtitle: "We'll notify you as soon as your parcel is ready for collection.",
    },
    fuel: {
      title: "Express order ready for pump collection.",
      subtitle: "Collect your order at the forecourt counter.",
    },
    express: {
      title: "Done! Express order is at the counter.",
      subtitle: "Swing by the 24-hour pickup window whenever you're ready.",
    },
    cart: {
      title: "Done! Your order is confirmed.",
      subtitle: "Thank you for shopping with the Spargs family.",
    },
    orders: {
      title: "Receipts synced cleanly.",
      subtitle: "Everything is up to date across your Spargs profile.",
    },
  },
} as const;
