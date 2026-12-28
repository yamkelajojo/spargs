import type {
  BannerDesignId,
  BannerDesignMeta,
  BannerGroupId,
  BannerThemeMeta,
  ClusterLayout,
} from "./types";

/* Font stacks - the font files are loaded once in app/layout.tsx. */
export const FONT = {
  poppins: '"Poppins", system-ui, sans-serif',
  archivo: '"Archivo", system-ui, sans-serif',
  anton: '"Anton", Impact, sans-serif',
  caveat: '"Caveat", cursive',
  playfair: '"Playfair Display", Georgia, serif',
  fraunces: '"Fraunces Variable", Georgia, serif',
  syne: '"Syne Variable", system-ui, sans-serif',
  grotesk: '"Space Grotesk Variable", system-ui, sans-serif',
  jetbrains: '"JetBrains Mono", ui-monospace, monospace',
  plexmono: '"IBM Plex Mono", ui-monospace, monospace',
} as const;

export interface RecipeTokens {
  bg: string;
  bg2: string;
  ink: string;
  inkSoft: string;
  accent: string;
  accent2: string;
  panel: string;
  panelInk: string;
  ctaBg: string;
  ctaInk: string;
  badgeBg: string;
  badgeInk: string;
  titleFont: string;
  bodyFont: string;
  titleWeight: string;
  titleSize: string;
  titleCase: "none" | "uppercase";
  titleStyle: "normal" | "italic";
  titleLetter: string;
  titleLine: string;
  eyebrowCase: "none" | "uppercase";
  eyebrowLetter: string;
  ctaRadius: string;
  ctaCase: "none" | "uppercase";
  ctaWeight: string;
  badgeRadius: string;
  badgeRotate: string;
  copyWidth: string;
  scrim: string;
  layout: ClusterLayout;
  seal: boolean;
  reflect: boolean;
  grain: boolean;
  rail: string;
  watermark: string;
  ticker: string;
  stageFilter: string;
  priceBg: string;
  priceInk: string;
  shader: string | null;
  shaderAccent: string;
  shaderSecondary: string;
}

const BASE: RecipeTokens = {
  bg: "#0B1428",
  bg2: "#13294B",
  ink: "#FFFFFF",
  inkSoft: "rgba(255,255,255,.72)",
  accent: "#F37021",
  accent2: "#FFC247",
  panel: "rgba(255,255,255,.1)",
  panelInk: "#FFFFFF",
  ctaBg: "#F37021",
  ctaInk: "#1A0900",
  badgeBg: "#F37021",
  badgeInk: "#FFFFFF",
  titleFont: FONT.grotesk,
  bodyFont: FONT.poppins,
  titleWeight: "700",
  titleSize: "4.1cqw",
  titleCase: "none",
  titleStyle: "normal",
  titleLetter: "-0.035em",
  titleLine: "0.98",
  eyebrowCase: "uppercase",
  eyebrowLetter: "0.14em",
  ctaRadius: "999px",
  ctaCase: "none",
  ctaWeight: "700",
  badgeRadius: "999px",
  badgeRotate: "0deg",
  copyWidth: "50%",
  scrim: "linear-gradient(90deg, rgba(0,0,0,.28), transparent)",
  layout: "arc",
  seal: false,
  reflect: false,
  grain: false,
  rail: "",
  watermark: "",
  ticker: "",
  stageFilter: "none",
  priceBg: "rgba(255,255,255,.92)",
  priceInk: "#0B1428",
  shader: null,
  shaderAccent: "#F37021",
  shaderSecondary: "#00468B",
};

const P = (overrides: Partial<RecipeTokens>): RecipeTokens => ({ ...BASE, ...overrides });

export interface BannerRecipe {
  id: BannerDesignId;
  name: string;
  group: BannerGroupId;
  blurb: string;
  tags: string[];
  tone: "dark" | "light";
  swatches: [string, string, string];
  palettes: Record<string, RecipeTokens>;
  themeMeta?: BannerThemeMeta[];
}

export const BANNER_GROUPS: { id: BannerGroupId; name: string; blurb: string }[] = [
  { id: "studio-sets", name: "Studio sets", blurb: "Lit stages, plinths and product theatre." },
  { id: "editorial-classics", name: "Editorial classics", blurb: "Magazine-style layouts and strong art direction." },
  { id: "modern-graphics", name: "Modern graphics", blurb: "Bold colour, pattern and clean type." },
  { id: "signature-palettes", name: "Signature palettes", blurb: "Six house looks, each with three colour moods." },
];

const SIGNATURE_THEME_KEYS: Record<string, string> = {
  "signature-atelier": "default",
  "signature-market": "default",
};

export const BANNER_RECIPES: Record<BannerDesignId, BannerRecipe> = {
  /* ------------------------------------------------------------------ */
  /*  Studio sets (from the spatial showcase collection)                 */
  /* ------------------------------------------------------------------ */
  "obsidian-studio": {
    id: "obsidian-studio",
    name: "Obsidian Studio",
    group: "studio-sets",
    blurb: "Dark-room spotlights, mirror floor and a warm orange kicker.",
    tags: ["Dark", "Premium", "Studio"],
    tone: "dark",
    swatches: ["#040B18", "#00468B", "#F37021"],
    palettes: {
      default: P({
        bg: "#040B18", bg2: "#0B1D35", ink: "#F4F8FF", inkSoft: "rgba(214,228,248,.76)",
        accent: "#F37021", accent2: "#2F7AE5", panel: "rgba(255,255,255,.09)",
        ctaBg: "#F37021", ctaInk: "#1B0A00", titleFont: FONT.syne, titleWeight: "800",
        titleSize: "4.05cqw", titleLine: "0.98", layout: "gallery", reflect: true, grain: true,
        scrim: "linear-gradient(90deg, rgba(4,11,24,.76), rgba(4,11,24,.12) 62%, transparent)",
        shader: "volumetric-obsidian", shaderAccent: "#F37021", shaderSecondary: "#00468B",
      }),
    },
  },
  "sunlit-market": {
    id: "sunlit-market",
    name: "Sunlit Market",
    group: "studio-sets",
    blurb: "Morning daylight through blinds, ivory walls and soft plinths.",
    tags: ["Light", "Fresh", "Editorial"],
    tone: "light",
    swatches: ["#F7F1E6", "#0D7F6B", "#F37021"],
    palettes: {
      default: P({
        bg: "#F7F1E6", bg2: "#E4EDF8", ink: "#15253B", inkSoft: "#516174",
        accent: "#0D7F6B", accent2: "#F37021", panel: "rgba(255,255,255,.62)", panelInk: "#15253B",
        ctaBg: "#153A35", ctaInk: "#FFFFFF", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.2cqw", titleLine: "1.0",
        layout: "gallery", scrim: "linear-gradient(90deg, rgba(247,241,230,.82), rgba(247,241,230,.2) 58%, transparent)",
        shader: "sunlit-dapple", shaderAccent: "#0D7F6B", shaderSecondary: "#F37021",
      }),
    },
  },
  "kinetic-blast": {
    id: "kinetic-blast",
    name: "Kinetic Blast",
    group: "studio-sets",
    blurb: "Orange and cobalt split with a halftone burst and yellow starburst.",
    tags: ["Bold", "Sale", "Seal"],
    tone: "dark",
    swatches: ["#F37021", "#00468B", "#FFE600"],
    palettes: {
      default: P({
        bg: "#F37021", bg2: "#00468B", ink: "#FFFFFF", inkSoft: "rgba(255,255,255,.82)",
        accent: "#FFE600", accent2: "#F37021", ctaBg: "#FFE600", ctaInk: "#001B3D",
        badgeBg: "#FFE600", badgeInk: "#001B3D", titleFont: FONT.archivo, titleWeight: "900",
        titleSize: "4.55cqw", titleCase: "uppercase", titleLetter: "-0.035em", titleLine: "0.88",
        layout: "arc", seal: true, scrim: "linear-gradient(90deg, rgba(0,43,92,.7), rgba(0,43,92,.12) 58%, transparent)",
        shader: "kinetic-halftone", shaderAccent: "#F37021", shaderSecondary: "#00468B",
      }),
    },
  },
  "frame-break-portal": {
    id: "frame-break-portal",
    name: "Frame-Break Portal",
    group: "studio-sets",
    blurb: "A deep navy aperture with products bursting past its bevelled edge.",
    tags: ["Light", "Architectural", "Depth"],
    tone: "light",
    swatches: ["#EDF4FB", "#002B5C", "#F37021"],
    palettes: {
      default: P({
        bg: "#EDF4FB", bg2: "#D8E7F5", ink: "#062247", inkSoft: "#3F5876",
        accent: "#F37021", accent2: "#00468B", panel: "#FFFFFF", panelInk: "#062247",
        ctaBg: "#002B5C", ctaInk: "#FFFFFF", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.grotesk, titleWeight: "700", titleSize: "4.05cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "47%", badgeRadius: "8px", ctaRadius: "10px",
        scrim: "linear-gradient(90deg, rgba(237,244,251,.9), rgba(237,244,251,.24) 56%, transparent)",
      }),
    },
  },
  "prism-pavilion": {
    id: "prism-pavilion",
    name: "Prism Pavilion",
    group: "studio-sets",
    blurb: "Refractive blue caustics, frosted glass and floating shelves.",
    tags: ["Dark", "Glass", "Fresh"],
    tone: "dark",
    swatches: ["#06142B", "#38BDF8", "#F37021"],
    palettes: {
      default: P({
        bg: "#06142B", bg2: "#0D3256", ink: "#F3FAFF", inkSoft: "rgba(199,224,244,.76)",
        accent: "#38BDF8", accent2: "#F37021", panel: "rgba(255,255,255,.12)", panelInk: "#F3FAFF",
        ctaBg: "#38BDF8", ctaInk: "#04213A", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.syne, titleWeight: "700", titleSize: "3.9cqw", titleLine: "1.0",
        layout: "gallery", copyWidth: "48%", badgeRadius: "14px", ctaRadius: "12px",
        scrim: "linear-gradient(90deg, rgba(6,20,43,.78), rgba(6,20,43,.16) 60%, transparent)",
        shader: "liquid-prism", shaderAccent: "#F37021", shaderSecondary: "#38BDF8",
      }),
    },
  },
  "runway-monolith": {
    id: "runway-monolith",
    name: "Runway Monolith",
    group: "studio-sets",
    blurb: "Gallery light curtains, concrete blocks and monumental serif type.",
    tags: ["Dark", "Fashion", "Luxury"],
    tone: "dark",
    swatches: ["#0D0F14", "#FAF8F4", "#F37021"],
    palettes: {
      default: P({
        bg: "#0C0D11", bg2: "#1C1C22", ink: "#F8F4EC", inkSoft: "rgba(226,218,204,.74)",
        accent: "#F37021", accent2: "#C8A56A", panel: "rgba(255,255,255,.08)", panelInk: "#F8F4EC",
        ctaBg: "#F8F4EC", ctaInk: "#141414", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.playfair, titleWeight: "500", titleSize: "4.0cqw", titleLine: "1.02",
        layout: "lineup", copyWidth: "47%", reflect: true, badgeRadius: "0px", ctaRadius: "2px", ctaCase: "uppercase",
        scrim: "linear-gradient(90deg, rgba(10,10,14,.82), rgba(10,10,14,.22) 60%, transparent)",
        shader: "runway-curtain", shaderAccent: "#C8A56A", shaderSecondary: "#3B445B",
      }),
    },
  },
  "isometric-arcade": {
    id: "isometric-arcade",
    name: "Isometric Arcade",
    group: "studio-sets",
    blurb: "Blueprint blue, a diamond grid and stepped podium blocks.",
    tags: ["Dark", "Tech", "Playful"],
    tone: "dark",
    swatches: ["#04142E", "#0B3B78", "#F37021"],
    palettes: {
      default: P({
        bg: "#04142E", bg2: "#0B3B78", ink: "#EAF4FF", inkSoft: "rgba(181,210,240,.76)",
        accent: "#F37021", accent2: "#5AD8FF", panel: "rgba(12,40,88,.72)", panelInk: "#EAF4FF",
        ctaBg: "#F37021", ctaInk: "#FFFFFF", badgeBg: "#FFE600", badgeInk: "#0B1B2E",
        titleFont: FONT.grotesk, titleWeight: "700", titleSize: "4.0cqw", titleLine: "0.97",
        layout: "arc", copyWidth: "48%", badgeRadius: "6px", ctaRadius: "8px",
        scrim: "linear-gradient(90deg, rgba(4,20,46,.78), rgba(4,20,46,.16) 60%, transparent)",
        shader: "isometric-grid", shaderAccent: "#F37021", shaderSecondary: "#0B3B78",
      }),
    },
  },

  /* ------------------------------------------------------------------ */
  /*  Editorial classics (from the banner engine collection)             */
  /* ------------------------------------------------------------------ */
  "atelier-velvet": {
    id: "atelier-velvet",
    name: "Atelier Velvet",
    group: "editorial-classics",
    blurb: "Velvet cyclorama, one warm key light and a rotating price seal.",
    tags: ["Dark", "Luxury", "Studio"],
    tone: "dark",
    swatches: ["#06070D", "#1B2740", "#FF6A13"],
    palettes: {
      default: P({
        bg: "#06070D", bg2: "#1B2437", ink: "#FFF8EE", inkSoft: "rgba(224,214,198,.74)",
        accent: "#FF6A13", accent2: "#F3C28C", panel: "rgba(255,255,255,.07)", panelInk: "#FFF8EE",
        ctaBg: "#FF6A13", ctaInk: "#1D0A00", badgeBg: "#FFF4E4", badgeInk: "#141414",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.25cqw", titleLine: "1.0",
        layout: "gallery", copyWidth: "48%", reflect: true, grain: true,
        scrim: "linear-gradient(90deg, rgba(6,7,13,.82), rgba(6,7,13,.18) 60%, transparent)",
      }),
    },
  },
  broadsheet: {
    id: "broadsheet",
    name: "Broadsheet",
    group: "editorial-classics",
    blurb: "Newsprint, Playfair headlines, a red rule and press-screened products.",
    tags: ["Light", "Editorial", "Print"],
    tone: "light",
    swatches: ["#F4F1EA", "#E6263B", "#0B1428"],
    palettes: {
      default: P({
        bg: "#F4F1EA", bg2: "#E7E1D4", ink: "#0B1428", inkSoft: "#4C4A43",
        accent: "#E6263B", accent2: "#0B1428", panel: "#F9F6EF", panelInk: "#0B1428",
        ctaBg: "#E6263B", ctaInk: "#FFFFFF", badgeBg: "#0B1428", badgeInk: "#FFFFFF",
        titleFont: FONT.playfair, titleWeight: "900", titleSize: "4.65cqw", titleLetter: "-0.04em", titleLine: "0.92",
        layout: "lineup", copyWidth: "51%", badgeRadius: "0px", ctaRadius: "0px",
        stageFilter: "grayscale(1) contrast(1.14) brightness(1.02)",
        scrim: "linear-gradient(90deg, rgba(244,241,234,.92), rgba(244,241,234,.3) 58%, transparent)",
      }),
    },
  },
  "fresh-market-classic": {
    id: "fresh-market-classic",
    name: "Fresh Market",
    group: "editorial-classics",
    blurb: "High-key ice blue, caustic bloom and frosted glass info panels.",
    tags: ["Light", "Fresh", "Clean"],
    tone: "light",
    swatches: ["#EAF4FF", "#FFFFFF", "#12B76A"],
    palettes: {
      default: P({
        bg: "#EAF4FF", bg2: "#FFFFFF", ink: "#0E2C2A", inkSoft: "#4E6B69",
        accent: "#12B76A", accent2: "#F37021", panel: "rgba(255,255,255,.64)", panelInk: "#0E2C2A",
        ctaBg: "#0E6B4F", ctaInk: "#FFFFFF", badgeBg: "#12B76A", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "500", titleSize: "4.1cqw", titleLine: "1.0",
        layout: "arc", copyWidth: "49%", badgeRadius: "14px", ctaRadius: "14px",
        scrim: "linear-gradient(90deg, rgba(234,244,255,.86), rgba(234,244,255,.22) 58%, transparent)",
        shader: "sunlit-dapple", shaderAccent: "#12B76A", shaderSecondary: "#F37021",
      }),
    },
  },
  "pop-promo": {
    id: "pop-promo",
    name: "Pop Promo",
    group: "editorial-classics",
    blurb: "Sticker cutouts, colour blocks, chromatic type and a spinning burst.",
    tags: ["Bold", "Sale", "Pop"],
    tone: "dark",
    swatches: ["#FF5A1F", "#2B1BD6", "#FFE14D"],
    palettes: {
      default: P({
        bg: "#FF5A1F", bg2: "#2B1BD6", ink: "#FFFDF3", inkSoft: "rgba(255,241,214,.86)",
        accent: "#FFE14D", accent2: "#2B1BD6", ctaBg: "#FFE14D", ctaInk: "#1A0B52",
        badgeBg: "#2B1BD6", badgeInk: "#FFFFFF", titleFont: FONT.archivo, titleWeight: "900",
        titleSize: "4.8cqw", titleCase: "uppercase", titleLetter: "-0.04em", titleLine: "0.86",
        layout: "arc", seal: true, copyWidth: "49%",
        scrim: "linear-gradient(90deg, rgba(43,27,214,.64), rgba(43,27,214,.08) 58%, transparent)",
        shader: "kinetic-halftone", shaderAccent: "#FF5A1F", shaderSecondary: "#2B1BD6",
      }),
    },
  },
  cinema: {
    id: "cinema",
    name: "Cinema",
    group: "editorial-classics",
    blurb: "Letterbox bars, volumetric orange shafts and a cool teal grade.",
    tags: ["Dark", "Dramatic", "Sale"],
    tone: "dark",
    swatches: ["#02040A", "#0E2436", "#FF6A13"],
    palettes: {
      default: P({
        bg: "#02040A", bg2: "#0E2436", ink: "#F6F0E3", inkSoft: "rgba(197,209,212,.76)",
        accent: "#FF6A13", accent2: "#1FB6B0", panel: "rgba(8,20,32,.7)", panelInk: "#F6F0E3",
        ctaBg: "#FF6A13", ctaInk: "#180800", badgeBg: "#F6F0E3", badgeInk: "#071018",
        titleFont: FONT.archivo, titleWeight: "800", titleSize: "3.7cqw", titleCase: "uppercase",
        titleLetter: "-0.02em", titleLine: "0.94", layout: "gallery", copyWidth: "50%",
        badgeRadius: "2px", ctaRadius: "2px", ctaCase: "uppercase", grain: true,
        stageFilter: "saturate(.88) contrast(1.06)",
        scrim: "linear-gradient(90deg, rgba(2,4,10,.86), rgba(2,4,10,.2) 62%, transparent)",
        shader: "volumetric-obsidian", shaderAccent: "#FF6A13", shaderSecondary: "#1FB6B0",
      }),
    },
  },
  "burst-crate": {
    id: "burst-crate",
    name: "Burst Crate",
    group: "editorial-classics",
    blurb: "A crate bursts open: conic rays, outlined display type and flying product.",
    tags: ["Dark", "Bold", "Sale"],
    tone: "dark",
    swatches: ["#0B1428", "#2F7AE5", "#FFC247"],
    palettes: {
      default: P({
        bg: "#0B1428", bg2: "#2F7AE5", ink: "#FFFFFF", inkSoft: "rgba(206,224,251,.8)",
        accent: "#FFC247", accent2: "#FF6A13", ctaBg: "#FFC247", ctaInk: "#0B1428",
        badgeBg: "#FF6A13", badgeInk: "#FFFFFF", titleFont: FONT.anton, titleWeight: "400",
        titleSize: "5.2cqw", titleCase: "uppercase", titleLetter: "0.005em", titleLine: "0.92",
        layout: "arc", seal: true, copyWidth: "45%", ctaRadius: "4px",
        scrim: "linear-gradient(90deg, rgba(11,20,40,.82), rgba(11,20,40,.2) 56%, transparent)",
      }),
    },
  },
  "runway-spotlight": {
    id: "runway-spotlight",
    name: "Runway Spotlight",
    group: "editorial-classics",
    blurb: "Gold rim light, a spotlight cone, mirror floor and Playfair type.",
    tags: ["Dark", "Fashion", "Nxiba"],
    tone: "dark",
    swatches: ["#1B1712", "#5D4A38", "#D8B03A"],
    palettes: {
      default: P({
        bg: "#1B1712", bg2: "#3C2F23", ink: "#F5ECDD", inkSoft: "rgba(212,198,178,.76)",
        accent: "#D8B03A", accent2: "#F37021", ctaBg: "#D8B03A", ctaInk: "#1B1308",
        badgeBg: "#F5ECDD", badgeInk: "#1B1308", titleFont: FONT.playfair, titleWeight: "500",
        titleSize: "4.35cqw", titleLetter: "-0.03em", titleLine: "1.0", layout: "lineup",
        copyWidth: "44%", reflect: true, badgeRadius: "2px", ctaRadius: "2px", ctaCase: "uppercase",
        stageFilter: "contrast(1.05) saturate(.9)",
        scrim: "linear-gradient(90deg, rgba(20,16,11,.84), rgba(20,16,11,.24) 58%, transparent)",
      }),
    },
  },
  "petrol-grid": {
    id: "petrol-grid",
    name: "Petrol Grid",
    group: "editorial-classics",
    blurb: "Perspective forecourt grid, LED price board and neon green accents.",
    tags: ["Dark", "Fuel", "Tech"],
    tone: "dark",
    swatches: ["#05070A", "#12202A", "#39FF88"],
    palettes: {
      default: P({
        bg: "#05070A", bg2: "#10202A", ink: "#F2F7EF", inkSoft: "rgba(166,190,178,.78)",
        accent: "#39FF88", accent2: "#FFD23F", panel: "rgba(5,18,12,.74)", panelInk: "#C9FFE2",
        ctaBg: "#39FF88", ctaInk: "#032012", badgeBg: "#FFD23F", badgeInk: "#10200A",
        titleFont: FONT.plexmono, titleWeight: "700", titleSize: "3.45cqw", titleCase: "uppercase",
        titleLetter: "-0.025em", titleLine: "0.98", layout: "lineup", copyWidth: "52%",
        badgeRadius: "2px", ctaRadius: "2px", ctaCase: "uppercase", ctaWeight: "700",
        scrim: "linear-gradient(90deg, rgba(5,7,10,.9), rgba(5,7,10,.26) 60%, transparent)",
        shader: "isometric-grid", shaderAccent: "#39FF88", shaderSecondary: "#114444",
      }),
    },
  },

  /* ------------------------------------------------------------------ */
  /*  Modern graphics (from the 3D cutout design library)                 */
  /* ------------------------------------------------------------------ */
  "neon-pulse": {
    id: "neon-pulse",
    name: "Neon Pulse",
    group: "modern-graphics",
    blurb: "Deep navy stage, neon rim light, grid floor and diagonal beams.",
    tags: ["Dark", "Neon", "Tech"],
    tone: "dark",
    swatches: ["#060B1F", "#F97316", "#22D3EE"],
    palettes: {
      default: P({
        bg: "#060B1F", bg2: "#101C4E", ink: "#F4F7FF", inkSoft: "rgba(172,190,232,.78)",
        accent: "#F97316", accent2: "#22D3EE", panel: "rgba(12,22,58,.74)", panelInk: "#EAF2FF",
        ctaBg: "#F97316", ctaInk: "#160800", badgeBg: "#22D3EE", badgeInk: "#03141C",
        titleFont: FONT.grotesk, titleWeight: "700", titleSize: "4.35cqw", titleCase: "uppercase",
        titleLetter: "-0.04em", titleLine: "0.92", layout: "arc", copyWidth: "48%",
        scrim: "linear-gradient(90deg, rgba(6,11,31,.82), rgba(6,11,31,.16) 58%, transparent)",
      }),
    },
  },
  "paper-pop": {
    id: "paper-pop",
    name: "Paper Pop",
    group: "modern-graphics",
    blurb: "Torn cream paper, halftone dots and hard-shadow sticker cutouts.",
    tags: ["Light", "Playful", "Sticker"],
    tone: "light",
    swatches: ["#FFF6E9", "#FF5A1F", "#141414"],
    palettes: {
      default: P({
        bg: "#FFF6E9", bg2: "#F7E7D2", ink: "#141414", inkSoft: "#4E463E",
        accent: "#FF5A1F", accent2: "#1B2A5B", panel: "#FFFDF8", panelInk: "#141414",
        ctaBg: "#141414", ctaInk: "#FFF6E9", badgeBg: "#FF5A1F", badgeInk: "#FFFFFF",
        titleFont: FONT.syne, titleWeight: "800", titleSize: "4.3cqw", titleLine: "0.95",
        layout: "arc", copyWidth: "49%", badgeRotate: "-4deg",
        scrim: "linear-gradient(90deg, rgba(255,246,233,.92), rgba(255,246,233,.26) 58%, transparent)",
      }),
    },
  },
  "aurora-glass": {
    id: "aurora-glass",
    name: "Aurora Glass",
    group: "modern-graphics",
    blurb: "Soft aurora colour, a frosted copy card and glass pedestals.",
    tags: ["Light", "Glass", "Soft"],
    tone: "light",
    swatches: ["#DCE7FF", "#5EEAD4", "#FDBA74"],
    palettes: {
      default: P({
        bg: "#DCE7FF", bg2: "#FBD9C0", ink: "#172554", inkSoft: "#3D4A73",
        accent: "#0D9488", accent2: "#FB923C", panel: "rgba(255,255,255,.5)", panelInk: "#172554",
        ctaBg: "#172554", ctaInk: "#FFFFFF", badgeBg: "#0D9488", badgeInk: "#FFFFFF",
        titleFont: FONT.grotesk, titleWeight: "600", titleSize: "3.95cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "46%", badgeRadius: "14px", ctaRadius: "14px",
        scrim: "linear-gradient(90deg, rgba(255,255,255,.42), transparent 64%)",
      }),
    },
  },
  "brutal-grid": {
    id: "brutal-grid",
    name: "Brutal Grid",
    group: "modern-graphics",
    blurb: "Off-white grid, black rules, mono details and an electric orange block.",
    tags: ["Light", "Loud", "Type"],
    tone: "light",
    swatches: ["#F2F0EB", "#111111", "#FF4D00"],
    palettes: {
      default: P({
        bg: "#F2F0EB", bg2: "#E5E2DA", ink: "#111111", inkSoft: "#3F3D39",
        accent: "#FF4D00", accent2: "#111111", panel: "#F2F0EB", panelInk: "#111111",
        ctaBg: "#111111", ctaInk: "#F2F0EB", badgeBg: "#FF4D00", badgeInk: "#FFFFFF",
        titleFont: FONT.archivo, titleWeight: "900", titleSize: "4.55cqw", titleCase: "uppercase",
        titleLetter: "-0.045em", titleLine: "0.86", layout: "gallery", copyWidth: "48%",
        badgeRadius: "0px", ctaRadius: "0px", ctaCase: "uppercase",
        scrim: "linear-gradient(90deg, rgba(242,240,235,.95), rgba(242,240,235,.42) 56%, transparent)",
      }),
    },
  },
  "sunset-market": {
    id: "sunset-market",
    name: "Sunset Market",
    group: "modern-graphics",
    blurb: "A retro arched sunset, striped sun and warm horizon.",
    tags: ["Retro", "Warm", "Fresh"],
    tone: "dark",
    swatches: ["#7C2D12", "#FB923C", "#FDE68A"],
    palettes: {
      default: P({
        bg: "#7C2D12", bg2: "#FB923C", ink: "#FFF7E6", inkSoft: "rgba(255,226,184,.84)",
        accent: "#FDE68A", accent2: "#7C2D12", panel: "rgba(124,45,18,.55)", panelInk: "#FFF7E6",
        ctaBg: "#FDE68A", ctaInk: "#5A1B06", badgeBg: "#FFF7E6", badgeInk: "#7C2D12",
        titleFont: FONT.fraunces, titleWeight: "700", titleSize: "4.35cqw", titleLine: "0.95",
        layout: "lineup", copyWidth: "45%", badgeRadius: "10px", ctaRadius: "10px",
        scrim: "linear-gradient(90deg, rgba(84,27,8,.7), rgba(84,27,8,.1) 58%, transparent)",
      }),
    },
  },
  "midnight-orbit": {
    id: "midnight-orbit",
    name: "Midnight Orbit",
    group: "modern-graphics",
    blurb: "Near-black indigo with orbit rings, a glowing core and star dust.",
    tags: ["Dark", "Cosmic", "Premium"],
    tone: "dark",
    swatches: ["#0B0620", "#A78BFA", "#F97316"],
    palettes: {
      default: P({
        bg: "#0B0620", bg2: "#1A0F3D", ink: "#F4F0FF", inkSoft: "rgba(188,172,226,.78)",
        accent: "#A78BFA", accent2: "#F97316", panel: "rgba(24,14,58,.72)", panelInk: "#F4F0FF",
        ctaBg: "#F97316", ctaInk: "#1D0C00", badgeBg: "#A78BFA", badgeInk: "#0B0620",
        titleFont: FONT.syne, titleWeight: "700", titleSize: "4.2cqw", titleLine: "0.95",
        layout: "arc", copyWidth: "46%", badgeRadius: "14px", ctaRadius: "12px",
        scrim: "linear-gradient(90deg, rgba(11,6,32,.82), rgba(11,6,32,.16) 58%, transparent)",
      }),
    },
  },

  /* ------------------------------------------------------------------ */
  /*  Signature palettes (from the container-query banner library)       */
  /* ------------------------------------------------------------------ */
  "signature-atelier": {
    id: "signature-atelier",
    name: "Atelier Signature",
    group: "signature-palettes",
    blurb: "Sculptural plaster wall, arch and plinth. Three studio moods.",
    tags: ["Studio", "Classic", "3 palettes"],
    tone: "light",
    swatches: ["#EFE8DC", "#00468B", "#F37021"],
    palettes: {
      porcelain: P({
        bg: "#EFE8DC", bg2: "#D9CDB9", ink: "#14233C", inkSoft: "#4A5568",
        accent: "#C4500E", accent2: "#00468B", panel: "#F8F5EF", panelInk: "#14233C",
        ctaBg: "#00468B", ctaInk: "#FFFFFF", badgeBg: "#C4500E", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.25cqw", titleLine: "1.0",
        layout: "gallery", copyWidth: "48%", reflect: true,
        scrim: "linear-gradient(90deg, rgba(239,232,220,.9), rgba(239,232,220,.26) 58%, transparent)",
      }),
      midnight: P({
        bg: "#0A1A35", bg2: "#16305A", ink: "#F3F7FF", inkSoft: "rgba(180,198,226,.78)",
        accent: "#F37021", accent2: "#A8C5DF", panel: "rgba(16,38,76,.82)", panelInk: "#F3F7FF",
        ctaBg: "#F37021", ctaInk: "#1C0A00", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.25cqw", titleLine: "1.0",
        layout: "gallery", copyWidth: "48%", reflect: true,
        scrim: "linear-gradient(90deg, rgba(10,26,53,.84), rgba(10,26,53,.2) 60%, transparent)",
      }),
      clay: P({
        bg: "#A8482C", bg2: "#C66A48", ink: "#FFF4EA", inkSoft: "rgba(255,224,207,.82)",
        accent: "#FFD8A8", accent2: "#2F4A3A", panel: "rgba(140,54,31,.8)", panelInk: "#FFF4EA",
        ctaBg: "#FFF1E3", ctaInk: "#6D2412", badgeBg: "#2F4A3A", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.25cqw", titleLine: "1.0",
        layout: "gallery", copyWidth: "48%", reflect: true,
        scrim: "linear-gradient(90deg, rgba(140,54,31,.68), rgba(140,54,31,.1) 60%, transparent)",
      }),
    },
    themeMeta: [
      { key: "porcelain", name: "Porcelain", swatches: ["#EFE8DC", "#00468B", "#F37021"] },
      { key: "midnight", name: "Midnight", swatches: ["#0A1A35", "#F37021", "#A8C5DF"] },
      { key: "clay", name: "Clay", swatches: ["#A8482C", "#FFF1E3", "#2F4A3A"] },
    ],
  },
  "signature-market": {
    id: "signature-market",
    name: "Morning Market",
    group: "signature-palettes",
    blurb: "A timber table in low morning sun with drifting leaf shade.",
    tags: ["Fresh", "Editorial", "3 palettes"],
    tone: "light",
    swatches: ["#F3EAD7", "#1F4A32", "#D9622B"],
    palettes: {
      morning: P({
        bg: "#F3EAD7", bg2: "#E5D4B5", ink: "#1F4A32", inkSoft: "#4A5D4E",
        accent: "#D9622B", accent2: "#E4B451", panel: "#FBF4E5", panelInk: "#1F4A32",
        ctaBg: "#1F4A32", ctaInk: "#FFF8EA", badgeBg: "#D9622B", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.35cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "47%",
        scrim: "linear-gradient(90deg, rgba(243,234,215,.9), rgba(243,234,215,.24) 58%, transparent)",
      }),
      orchard: P({
        bg: "#1F3D2E", bg2: "#2E5640", ink: "#F2E6C9", inkSoft: "rgba(210,206,170,.8)",
        accent: "#F3A43B", accent2: "#F2E6C9", panel: "rgba(18,44,31,.82)", panelInk: "#F2E6C9",
        ctaBg: "#F3A43B", ctaInk: "#241300", badgeBg: "#F3A43B", badgeInk: "#231200",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.35cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "47%",
        scrim: "linear-gradient(90deg, rgba(31,61,46,.84), rgba(31,61,46,.18) 58%, transparent)",
      }),
      coast: P({
        bg: "#DCEBF2", bg2: "#BFD8E4", ink: "#0C3B5E", inkSoft: "#3D637A",
        accent: "#EF6A3A", accent2: "#F4C67A", panel: "#F4FAFC", panelInk: "#0C3B5E",
        ctaBg: "#0C3B5E", ctaInk: "#FFFFFF", badgeBg: "#EF6A3A", badgeInk: "#FFFFFF",
        titleFont: FONT.fraunces, titleWeight: "600", titleSize: "4.35cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "47%",
        scrim: "linear-gradient(90deg, rgba(220,235,242,.9), rgba(220,235,242,.24) 58%, transparent)",
      }),
    },
    themeMeta: [
      { key: "morning", name: "Morning", swatches: ["#F3EAD7", "#1F4A32", "#D9622B"] },
      { key: "orchard", name: "Orchard", swatches: ["#1F3D2E", "#F2E6C9", "#F3A43B"] },
      { key: "coast", name: "Coast", swatches: ["#DCEBF2", "#0C3B5E", "#EF6A3A"] },
    ],
  },
  "signature-megaphone": {
    id: "signature-megaphone",
    name: "Megaphone",
    group: "signature-palettes",
    blurb: "High-energy pop retail: sunburst, halftone, stacked type and a starburst.",
    tags: ["Sale", "Loud", "3 palettes"],
    tone: "dark",
    swatches: ["#F37021", "#002B5C", "#FFD23F"],
    palettes: {
      sunrise: P({
        bg: "#F37021", bg2: "#FF8E3C", ink: "#FFF6E5", inkSoft: "rgba(255,226,196,.88)",
        accent: "#FFD23F", accent2: "#002B5C", panel: "#002B5C", panelInk: "#FFF6E5",
        ctaBg: "#002B5C", ctaInk: "#FFF6E5", badgeBg: "#FFD23F", badgeInk: "#002B5C",
        titleFont: FONT.archivo, titleWeight: "900", titleSize: "5.05cqw", titleCase: "uppercase",
        titleLetter: "-0.045em", titleLine: "0.86", layout: "arc", seal: true, copyWidth: "48%",
        badgeRadius: "14px", scrim: "linear-gradient(90deg, rgba(0,43,92,.58), rgba(0,43,92,.06) 58%, transparent)",
      }),
      cobalt: P({
        bg: "#0A4FC4", bg2: "#083A96", ink: "#F7FAFF", inkSoft: "rgba(200,217,255,.86)",
        accent: "#FFD23F", accent2: "#FF5A36", panel: "#082C6E", panelInk: "#F7FAFF",
        ctaBg: "#FFD23F", ctaInk: "#082C6E", badgeBg: "#FF5A36", badgeInk: "#FFFFFF",
        titleFont: FONT.archivo, titleWeight: "900", titleSize: "5.05cqw", titleCase: "uppercase",
        titleLetter: "-0.045em", titleLine: "0.86", layout: "arc", seal: true, copyWidth: "48%",
        badgeRadius: "14px", scrim: "linear-gradient(90deg, rgba(4,35,92,.8), rgba(4,35,92,.14) 58%, transparent)",
      }),
      bubblegum: P({
        bg: "#FF6F91", bg2: "#FF92AD", ink: "#1B1446", inkSoft: "#4A3576",
        accent: "#C8FF5A", accent2: "#1B1446", panel: "#1B1446", panelInk: "#FFF7FB",
        ctaBg: "#1B1446", ctaInk: "#FFF7FB", badgeBg: "#C8FF5A", badgeInk: "#1B1446",
        titleFont: FONT.archivo, titleWeight: "900", titleSize: "5.05cqw", titleCase: "uppercase",
        titleLetter: "-0.045em", titleLine: "0.86", layout: "arc", seal: true, copyWidth: "48%",
        badgeRadius: "14px", scrim: "linear-gradient(90deg, rgba(255,111,145,.72), rgba(255,111,145,.12) 58%, transparent)",
      }),
    },
    themeMeta: [
      { key: "sunrise", name: "Sunrise", swatches: ["#F37021", "#002B5C", "#FFD23F"] },
      { key: "cobalt", name: "Cobalt", swatches: ["#0A4FC4", "#FFD23F", "#FF5A36"] },
      { key: "bubblegum", name: "Bubblegum", swatches: ["#FF6F91", "#1B1446", "#C8FF5A"] },
    ],
  },
  "signature-orbit": {
    id: "signature-orbit",
    name: "Orbit",
    group: "signature-palettes",
    blurb: "Products circle a lit portal over a mirror floor under a star sky.",
    tags: ["Dark", "Cinematic", "3 palettes"],
    tone: "dark",
    swatches: ["#0B0A2A", "#F37021", "#5B6CFF"],
    palettes: {
      nebula: P({
        bg: "#0B0A2A", bg2: "#1A1750", ink: "#F4F2FF", inkSoft: "rgba(186,181,228,.8)",
        accent: "#F37021", accent2: "#5B6CFF", panel: "rgba(20,18,64,.78)", panelInk: "#F4F2FF",
        ctaBg: "#F37021", ctaInk: "#1C0A00", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.grotesk, titleWeight: "700", titleSize: "4.05cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "46%", reflect: true,
        scrim: "linear-gradient(90deg, rgba(11,10,42,.84), rgba(11,10,42,.2) 58%, transparent)",
      }),
      aurora: P({
        bg: "#03181C", bg2: "#06363A", ink: "#EFFFFB", inkSoft: "rgba(167,212,204,.8)",
        accent: "#38F2B4", accent2: "#2A7BFF", panel: "rgba(4,35,38,.78)", panelInk: "#EFFFFB",
        ctaBg: "#38F2B4", ctaInk: "#03201C", badgeBg: "#2A7BFF", badgeInk: "#FFFFFF",
        titleFont: FONT.grotesk, titleWeight: "700", titleSize: "4.05cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "46%", reflect: true,
        scrim: "linear-gradient(90deg, rgba(3,24,28,.84), rgba(3,24,28,.18) 58%, transparent)",
      }),
      ember: P({
        bg: "#1A0507", bg2: "#3D0E10", ink: "#FFF3E6", inkSoft: "rgba(220,182,172,.8)",
        accent: "#FF4D2E", accent2: "#FFB347", panel: "rgba(48,12,12,.78)", panelInk: "#FFF3E6",
        ctaBg: "#FF4D2E", ctaInk: "#220800", badgeBg: "#FFB347", badgeInk: "#2A1500",
        titleFont: FONT.grotesk, titleWeight: "700", titleSize: "4.05cqw", titleLine: "0.98",
        layout: "arc", copyWidth: "46%", reflect: true,
        scrim: "linear-gradient(90deg, rgba(26,5,7,.86), rgba(26,5,7,.2) 58%, transparent)",
      }),
    },
    themeMeta: [
      { key: "nebula", name: "Nebula", swatches: ["#0B0A2A", "#F37021", "#5B6CFF"] },
      { key: "aurora", name: "Aurora", swatches: ["#03181C", "#38F2B4", "#2A7BFF"] },
      { key: "ember", name: "Ember", swatches: ["#1A0507", "#FF4D2E", "#FFB347"] },
    ],
  },
  "signature-breakout": {
    id: "signature-breakout",
    name: "Breakout Box",
    group: "signature-palettes",
    blurb: "A Spargs box bursts open and the deals fly past the frame.",
    tags: ["Sale", "Playful", "3 palettes"],
    tone: "dark",
    swatches: ["#D7371F", "#FFF4E2", "#FFC933"],
    palettes: {
      paprika: P({
        bg: "#D7371F", bg2: "#A8240F", ink: "#FFF4E2", inkSoft: "rgba(255,226,207,.86)",
        accent: "#FFC933", accent2: "#8F1F0D", panel: "rgba(143,31,13,.84)", panelInk: "#FFF4E2",
        ctaBg: "#FFF4E2", ctaInk: "#8F1F0D", badgeBg: "#FFC933", badgeInk: "#3A1200",
        titleFont: FONT.poppins, titleWeight: "900", titleSize: "4.75cqw", titleCase: "uppercase",
        titleLetter: "-0.04em", titleLine: "0.9", layout: "arc", seal: true, copyWidth: "47%",
        scrim: "linear-gradient(90deg, rgba(143,31,13,.62), rgba(143,31,13,.08) 58%, transparent)",
      }),
      blueberry: P({
        bg: "#3B39A6", bg2: "#1B1A5C", ink: "#F4F1FF", inkSoft: "rgba(213,208,255,.86)",
        accent: "#FF9A4D", accent2: "#24236E", panel: "rgba(27,26,92,.84)", panelInk: "#F4F1FF",
        ctaBg: "#F4F1FF", ctaInk: "#24236E", badgeBg: "#FF9A4D", badgeInk: "#241400",
        titleFont: FONT.poppins, titleWeight: "900", titleSize: "4.75cqw", titleCase: "uppercase",
        titleLetter: "-0.04em", titleLine: "0.9", layout: "arc", seal: true, copyWidth: "47%",
        scrim: "linear-gradient(90deg, rgba(27,26,92,.7), rgba(27,26,92,.1) 58%, transparent)",
      }),
      mint: P({
        bg: "#CDF0E0", bg2: "#93D3BB", ink: "#0E3B33", inkSoft: "#27554C",
        accent: "#E8641A", accent2: "#0E3B33", panel: "#F2FBF7", panelInk: "#0E3B33",
        ctaBg: "#0E3B33", ctaInk: "#FFFFFF", badgeBg: "#E8641A", badgeInk: "#FFFFFF",
        titleFont: FONT.poppins, titleWeight: "900", titleSize: "4.75cqw", titleCase: "uppercase",
        titleLetter: "-0.04em", titleLine: "0.9", layout: "arc", seal: true, copyWidth: "47%",
        scrim: "linear-gradient(90deg, rgba(205,240,224,.88), rgba(205,240,224,.22) 58%, transparent)",
      }),
    },
    themeMeta: [
      { key: "paprika", name: "Paprika", swatches: ["#D7371F", "#FFF4E2", "#FFC933"] },
      { key: "blueberry", name: "Blueberry", swatches: ["#3B39A6", "#F4F1FF", "#FF9A4D"] },
      { key: "mint", name: "Mint", swatches: ["#CDF0E0", "#0E3B33", "#E8641A"] },
    ],
  },
  "signature-runway": {
    id: "signature-runway",
    name: "Runway Lookbook",
    group: "signature-palettes",
    blurb: "Monumental type, a spotlit catwalk, mirror floor and swinging price tags.",
    tags: ["Fashion", "Nxiba", "3 palettes"],
    tone: "dark",
    swatches: ["#12261D", "#ECE5D4", "#F37021"],
    palettes: {
      forest: P({
        bg: "#12261D", bg2: "#1D3A2C", ink: "#ECE5D4", inkSoft: "rgba(196,193,172,.8)",
        accent: "#F37021", accent2: "#ECE5D4", panel: "rgba(10,24,18,.8)", panelInk: "#ECE5D4",
        ctaBg: "#ECE5D4", ctaInk: "#12261D", badgeBg: "#F37021", badgeInk: "#FFFFFF",
        titleFont: FONT.playfair, titleWeight: "700", titleSize: "4.7cqw", titleLetter: "-0.04em", titleLine: "0.92",
        layout: "lineup", copyWidth: "45%", reflect: true, ctaRadius: "2px", badgeRadius: "2px",
        scrim: "linear-gradient(90deg, rgba(18,38,29,.86), rgba(18,38,29,.2) 58%, transparent)",
      }),
      bone: P({
        bg: "#E8E3DA", bg2: "#DAD3C6", ink: "#141414", inkSoft: "#5A564F",
        accent: "#E4461F", accent2: "#141414", panel: "#F4F0E8", panelInk: "#141414",
        ctaBg: "#141414", ctaInk: "#F4F0E8", badgeBg: "#E4461F", badgeInk: "#FFFFFF",
        titleFont: FONT.playfair, titleWeight: "700", titleSize: "4.7cqw", titleLetter: "-0.04em", titleLine: "0.92",
        layout: "lineup", copyWidth: "45%", reflect: true, ctaRadius: "2px", badgeRadius: "2px",
        scrim: "linear-gradient(90deg, rgba(232,227,218,.92), rgba(232,227,218,.3) 58%, transparent)",
      }),
      cobalt: P({
        bg: "#1533B8", bg2: "#0C2284", ink: "#F2EFE6", inkSoft: "rgba(203,213,246,.84)",
        accent: "#FFCC33", accent2: "#F2EFE6", panel: "rgba(11,31,113,.84)", panelInk: "#F2EFE6",
        ctaBg: "#FFCC33", ctaInk: "#1B235E", badgeBg: "#FFCC33", badgeInk: "#1B235E",
        titleFont: FONT.playfair, titleWeight: "700", titleSize: "4.7cqw", titleLetter: "-0.04em", titleLine: "0.92",
        layout: "lineup", copyWidth: "45%", reflect: true, ctaRadius: "2px", badgeRadius: "2px",
        scrim: "linear-gradient(90deg, rgba(11,31,113,.82), rgba(11,31,113,.2) 58%, transparent)",
      }),
    },
    themeMeta: [
      { key: "forest", name: "Forest", swatches: ["#12261D", "#ECE5D4", "#F37021"] },
      { key: "bone", name: "Bone", swatches: ["#E8E3DA", "#141414", "#E4461F"] },
      { key: "cobalt", name: "Cobalt", swatches: ["#1533B8", "#F2EFE6", "#FFCC33"] },
    ],
  },
};

export const BANNER_RECIPE_LIST: BannerRecipe[] = Object.values(BANNER_RECIPES);

export function isBannerDesignId(value: unknown): value is BannerDesignId {
  return typeof value === "string" && value in BANNER_RECIPES;
}

export function getRecipe(id: string | null | undefined): BannerRecipe {
  if (id && isBannerDesignId(id)) return BANNER_RECIPES[id];
  return BANNER_RECIPES["sunlit-market"];
}

/** Resolve a design's palette; unknown theme keys fall back to the first palette. */
export function resolveRecipeTokens(recipe: BannerRecipe, theme?: string | null): RecipeTokens {
  const keys = Object.keys(recipe.palettes);
  const key = theme && theme in recipe.palettes ? theme : keys[0];
  return recipe.palettes[key] ?? recipe.palettes[keys[0]];
}

export function getDesignMeta(recipe: BannerRecipe): BannerDesignMeta {
  const first = resolveRecipeTokens(recipe);
  return {
    id: recipe.id,
    name: recipe.name,
    group: recipe.group,
    blurb: recipe.blurb,
    tags: recipe.tags,
    tone: recipe.tone,
    swatches: recipe.swatches,
    themes: recipe.themeMeta,
  };
}

export const BANNER_DESIGN_META: BannerDesignMeta[] = BANNER_RECIPE_LIST.map(getDesignMeta);

export function groupedDesigns(): { id: BannerGroupId; name: string; blurb: string; designs: BannerDesignMeta[] }[] {
  return BANNER_GROUPS.map((group) => ({
    ...group,
    designs: BANNER_DESIGN_META.filter((d) => d.group === group.id),
  }));
}

export function defaultThemeFor(recipe: BannerRecipe): string {
  return Object.keys(recipe.palettes)[0];
}

export { SIGNATURE_THEME_KEYS };
