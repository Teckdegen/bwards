/** Bwards scroll story: card data and pixel icons. */
import { STOCKS, logoFor } from "../lib/stocks";

export { logoFor };

/** Each company's own brand color: the whole card is this one color. */
const COLORS: Record<string, string> = {
  AAPLc: "#111111",
  NVDAc: "#76B900",
  TSLAc: "#E82127",
  AMZNc: "#FF9900",
  METAc: "#0467DF",
  GOOGLc: "#4285F4",
  MSFTc: "#0078D4",
  MSTRc: "#D9202C",
  SNDKc: "#E31B23",
  SPCXc: "#000000",
};

/** Logos that stay in their own colors on the card (turning them white would erase them). */
const KEEP_LOGO_COLOR = new Set(["SNDKc"]);

export type CardData = { ticker: string; name: string; color: string; whiteLogo: boolean };

const S = (t: string): CardData => {
  const s = STOCKS.find((x) => x.ticker === t)!;
  return { ticker: s.ticker, name: s.name, color: COLORS[s.ticker], whiteLogo: !KEEP_LOGO_COLOR.has(s.ticker) };
};

/** 12 stock cards: 0–5 are the hero fan; 6–11 join later (Apple and NVIDIA appear twice to fill the wheel). */
export const CARDS: CardData[] = [
  S("METAc"), S("NVDAc"), S("AAPLc"), S("TSLAc"), S("AMZNc"), S("GOOGLc"),
  S("MSFTc"), S("SPCXc"), S("MSTRc"), S("SNDKc"), S("AAPLc"), S("NVDAc"),
];

/** 9×9 pixel icons. k ink, b Base blue, w white, p gold. */
const PAL: Record<string, string> = { k: "#0A0B0D", b: "#8FB8FF", w: "#FFFFFF", p: "#FFC24B" };

export const ICONS: string[][] = [
  // receipt
  [".kkkkkkk.", ".kwwwwwk.", ".kwbbbwk.", ".kwwwwwk.", ".kwbbwwk.", ".kwwwwwk.", ".kwbbbwk.", ".kwwwwwk.", ".kkwkwkk."],
  // gift box
  ["..k...k..", "...kbk...", "kkkkbkkkk", "kwwwbwwwk", "kbbbbbbbk", "kwwwbwwwk", "kwwwbwwwk", "kwwwbwwwk", "kkkkkkkkk"],
  // coin
  ["..kkkkk..", ".kpppppk.", "kpppkpppk", "kppkkkppk", "kpppkpppk", "kppkkkppk", "kpppkpppk", ".kpppppk.", "..kkkkk.."],
  // chart up
  ["......kbb", ".......bb", "......b.b", ".....b...", "..b.b....", ".b.b.....", "b........", "kkkkkkkkk", "........."],
  // gift card
  [".........", "kkkkkkkkk", "kbbbbbbbk", "kkkkkkkkk", "kwwwwwwwk", "kwppwwwwk", "kwwwwwwwk", "kkkkkkkkk", "........."],
  // star
  ["....p....", "...kpk...", "...ppp...", "kppppppkp", ".kpppppk.", "..ppppp..", "..pp.pp..", ".pk...kp.", "........."],
  // pixel B
  ["kkkkkkk..", "kbbbbbbk.", "kbbkkbbk.", "kbbbbbk..", "kbbkkbbk.", "kbbkkbbk.", "kbbbbbbk.", "kkkkkkk..", "........."],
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
