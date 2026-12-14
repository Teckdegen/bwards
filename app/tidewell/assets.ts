/** Trailr scroll story: studio cards, movie markets and pixel icons. */

/** Movie markets (used for the small stickers and tickers around the page). */
export type MovieData = { ticker: string; name: string; color: string };

export const MOVIES: MovieData[] = [
  { ticker: "AVGRS", name: "Avengers: Doomsday", color: "#7A1020" },
  { ticker: "DUNE3", name: "Dune: Part Three", color: "#B08A57" },
  { ticker: "ODSY", name: "The Odyssey", color: "#1F3A5F" },
  { ticker: "SPIDY", name: "Spider-Man: Brand New Day", color: "#D6202E" },
  { ticker: "TOY5", name: "Toy Story 5", color: "#2E7BE0" },
  { ticker: "MARIO", name: "Super Mario Galaxy", color: "#6A3FD0" },
  { ticker: "MOANA", name: "Moana", color: "#0FA3A3" },
  { ticker: "MANDO", name: "The Mandalorian & Grogu", color: "#55624F" },
  { ticker: "SPGRL", name: "Supergirl", color: "#C2185B" },
  { ticker: "MNION", name: "Minions 3", color: "#E8B400" },
  { ticker: "MJ", name: "Michael", color: "#151515" },
  { ticker: "AVTR3", name: "Avatar: Fire and Ash", color: "#E0521B" },
];

/**
 * Studio cards: one solid brand color with the studio's logo and name, like the old stock cards.
 * Logos live in /public/studios/<slug>.svg: most from Simple Icons (CC0); Marvel, Pixar,
 * Universal and Warner Bros. from Wikimedia Commons (public domain). In marvel.svg the black
 * "STUDIOS" text was made white so it shows on the dark card.
 */
/** keepColor: show the logo in its own colors instead of turning it white. */
export type CardData = { slug: string; name: string; color: string; keepColor?: boolean };

const STUDIOS: Record<string, CardData> = {
  marvel: { slug: "marvel", name: "Marvel Studios", color: "#151515", keepColor: true },
  wb: { slug: "warnerbros", name: "Warner Bros.", color: "#C99A1F", keepColor: true },
  universal: { slug: "universal", name: "Universal", color: "#141414" },
  pixar: { slug: "pixar", name: "Pixar", color: "#0FA3A3" },
  dc: { slug: "dcentertainment", name: "DC Studios", color: "#0078F0" },
  sony: { slug: "sony", name: "Sony Pictures", color: "#4A4A50" },
  paramount: { slug: "paramountplus", name: "Paramount", color: "#0B1E5B" },
  hbo: { slug: "hbo", name: "HBO", color: "#3B2A6B" },
  max: { slug: "max", name: "Max", color: "#5B2BE0" },
  nbc: { slug: "nbc", name: "NBC Universal", color: "#E8A800" },
  cbs: { slug: "cbs", name: "CBS", color: "#033963" },
};

/** 12 cards: 0–5 are the hero fan; 6–11 join later (Marvel appears twice to fill the wheel). */
export const CARDS: CardData[] = [
  STUDIOS.marvel, STUDIOS.wb, STUDIOS.universal, STUDIOS.pixar, STUDIOS.dc, STUDIOS.sony,
  STUDIOS.paramount, STUDIOS.hbo, STUDIOS.max, STUDIOS.nbc, STUDIOS.cbs, STUDIOS.marvel,
];

export const studioLogo = (slug: string) => `/studios/${slug}.svg`;
export const movie = (ticker: string) => MOVIES.find((m) => m.ticker === ticker)!;

/** 9×9 pixel icons. k ink, b Base blue, w white, p gold. */
const PAL: Record<string, string> = { k: "#0A0B0D", b: "#8FB8FF", w: "#FFFFFF", p: "#FFC24B", r: "#FF5A4E", u: "#0A2A9E" };

export const ICONS: string[][] = [
  // clapperboard
  ["kkkkkkkk.", "kwwkkwwkk", "kkkkkkkkk", "kbbbbbbbk", "kbbbbbbbk", "kbwwwwwbk", "kbbbbbbbk", "kbbbbbbbk", "kkkkkkkkk"],
  // popcorn
  [".w.w.w.w.", "wwpwwwpww", ".wwwwwww.", "kkkkkkkkk", "kwrwrwrwk", ".kwrwrwk.", ".kwrwrwk.", "..krwrk..", "..kkkkk.."],
  // ticket
  [".........", "kkkkkkkkk", "kpppkpppk", ".kppkppk.", ".kppkppk.", "kpppkpppk", "kkkkkkkkk", ".........", "........."],
  // chart up
  ["......kbb", ".......bb", "......b.b", ".....b...", "..b.b....", ".b.b.....", "b........", "kkkkkkkkk", "........."],
  // film reel
  ["..kkkkk..", ".kbbbbbk.", "kbwbbbwbk", "kbbbkbbbk", "kbbkwkbbk", "kbbbkbbbk", "kbwbbbwbk", ".kbbbbbk.", "..kkkkk.."],
  // star
  ["....p....", "...kpk...", "...ppp...", "kppppppkp", ".kpppppk.", "..ppppp..", "..pp.pp..", ".pk...kp.", "........."],
  // pixel Trailr mark: the folded play arrowhead, light-blue top, deep-blue bottom
  ["b........", ".bb......", "..bbb....", "..bbbbb..", "..uuuuuuu", "..uuuu...", "..uu.....", ".u.......", "........."],
];

export function iconSvg(rows: string[]) {
  let rects = "";
  rows.forEach((row, y) => {
    [...row].forEach((c, x) => {
      if (c !== ".") rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[c]}"/>`;
    });
  });
  return `<svg viewBox="0 0 9 9" width="100%" height="100%" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
}

/* ---------- the camera (from the original scroll story) ---------- */
const PREFIX = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
const proxy = (file: string, w: number) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(PREFIX + file)}&w=${w}&q=85`;

export const CAMERA_URL = proxy("hf_20261118_061547_10365665-40d3-4390-944f-7bcb10dc6d4a.png", 1400);

/** background-size / -position that shows crop box [x0,y0,x1,y1] (0–1 fractions) of a sheet. */
export function cropStyle([x0, y0, x1, y1]: [number, number, number, number]) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  return {
    backgroundSize: `${100 / dx}% ${100 / dy}%`,
    backgroundPosition: `${dx === 1 ? 0 : (x0 / (1 - dx)) * 100}% ${dy === 1 ? 0 : (y0 / (1 - dy)) * 100}%`,
  };
}
export const CAMERA_CROP: [number, number, number, number] = [0.148, 0.141, 0.879, 0.809];
