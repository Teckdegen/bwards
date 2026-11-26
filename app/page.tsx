"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { CAMERA_CROP, CAMERA_URL, CARDS, cropStyle, logoFor } from "./tidewell/assets";
import { initTidewell } from "./tidewell/engine";

/** $BWARDS on Base (launched on Clanker). */
const BWARDS_CA = "0x68a05A2230D24cB2b2E1bD6fF750f4c071bBccCC";
const BWARDS_URL = `https://clanker.world/clanker/${BWARDS_CA}`;

/** Contract address chip: shows a short CA and copies the full one on click. */
function CaChip() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BWARDS_CA);
    } catch {
      const t = document.createElement("textarea");
      t.value = BWARDS_CA;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button type="button" className="nav-ca" onClick={copy} title={`Copy ${BWARDS_CA}`} aria-label="Copy $BWARDS contract address">
      <span className="nav-ca-k">CA</span>
      <code>{copied ? "Copied!" : `${BWARDS_CA.slice(0, 6)}…${BWARDS_CA.slice(-4)}`}</code>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {copied ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></>}
      </svg>
    </button>
  );
}

const Sparkle = ({ size }: { size: string }) => (
  <span className="m-item m-pop m-sparkle" style={{ width: size, height: size, "--r": "0deg" } as CSSProperties}>
    <svg viewBox="0 0 20 20" width="100%" height="100%" aria-hidden>
      <path fill="#FFC24B" d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z" />
    </svg>
  </span>
);

/** Stock logo tile sticker for the manifesto. */
const Tile = ({ ticker, w, r }: { ticker: string; w: string; r: number }) => (
  <span className="m-item m-pop m-tile" style={{ width: w, height: w, "--r": `${r}deg` } as CSSProperties}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={logoFor(ticker)} alt="" />
  </span>
);

/** Mini gift card sticker. */
const MiniGift = ({ w, r, value }: { w: string; r: number; value: string }) => (
  <span className="m-item m-pop m-gift" style={{ width: w, "--r": `${r}deg` } as CSSProperties}>
    <i className="rv" />
    <i className="rh" />
    <b>{value}</b>
  </span>
);

const Label = ({ children, c, r, small, dot, light }: { children: ReactNode; c: string; r: number; small?: boolean; dot?: boolean; light?: boolean }) => (
  <span className={`m-item m-pop m-label ${small ? "small" : "big"}`} style={{ background: c, color: light ? "#fff" : undefined, "--r": `${r}deg` } as CSSProperties}>
    {children}
    {dot && <i className="m-dot" />}
  </span>
);

/** Manifesto word; `g` = grey. The engine splits it into characters. */
const W = ({ children, g }: { children: string; g?: boolean }) => <span className={`m-item m-word ${g ? "g" : ""}`}>{children}</span>;
const Pw = ({ children, g }: { children: ReactNode; g?: boolean }) => <span className={`pw ${g ? "g" : ""}`}>{children}</span>;
const Sw = ({ children, g }: { children: ReactNode; g?: boolean }) => <span className={`sw ${g ? "g" : ""}`}>{children}</span>;

/** Stock card: one solid brand color with the company's logo and name. */
function Card({ i }: { i: number }) {
  const c = CARDS[i];
  return (
    <div className="card sc" style={{ "--c": c.color } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`sc-logo ${c.whiteLogo ? "white" : ""}`} src={logoFor(c.ticker)} alt={`${c.name} logo`} />
      <span className="sc-name">{c.name}</span>
    </div>
  );
}

/** Messages that type onto the dot phone's screen. */
const PHONE_MESSAGES = ["AAPLc held", "Reward: $25", "Claim it?"];
const X_PATH = "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";

/**
 * The footer: a Nokia-style phone made only of dots, its screen text typed in dots,
 * and a dot 𝕏 icon. Every dot "writes in" (top to bottom) when the footer appears.
 */
function DotFooter() {
  const ref = useRef<HTMLCanvasElement>(null);
  const xRef = useRef<HTMLAnchorElement>(null);
  const buyRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const c = ref.current;
    const xa = xRef.current;
    const ba = buyRef.current;
    const outro = c?.closest(".outro") as HTMLElement | null;
    if (!c || !xa || !ba || !outro) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    type Dot = { x: number; y: number; r: number; a: number; d: number; col: string; key?: number };
    const KEY_LABELS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
    const NAV = 12;
    let W = 0, H = 0, k = 1, ox = 0, oy = 0;
    let body: Dot[] = [];
    let xDots: Dot[] = [];
    let textDots: Dot[] = [];
    let buyDots: Dot[] = [];
    let lcd = { x: 0, y: 0, w: 0, h: 0, step: 0 };
    let lcdDots: Dot[] = [];
    const rnd = (i: number) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

    const inRound = (x: number, y: number, rx: number, ry: number, rw: number, rh: number, r: number) => {
      if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
      const cx = Math.min(Math.max(x, rx + r), rx + rw - r);
      const cy = Math.min(Math.max(y, ry + r), ry + rh - r);
      return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
    };

    function layout() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = outro!.clientWidth;
      H = outro!.clientHeight;
      c!.width = W * dpr;
      c!.height = H * dpr;
      c!.style.width = `${W}px`;
      c!.style.height = `${H}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const side = W >= 820;
      // phone base geometry is 260×520
      if (side) {
        k = Math.min((H * 0.74) / 520, (W * 0.34) / 260);
        ox = W * 0.72 - 130 * k;
        oy = (H - 520 * k) / 2 + H * 0.03;
      } else {
        k = Math.min((H * 0.46) / 520, (W * 0.62) / 260);
        ox = W / 2 - 130 * k;
        oy = H * 0.29;
      }
      const G = 5.2; // base grid
      body = [];
      let i = 0;
      const keys: [number, number][] = [];
      for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) keys.push([66 + q * 64, 318 + r * 44]);
      // key numbers, sampled finely from a small mask so they read as dot-matrix digits
      const lab = document.createElement("canvas");
      lab.width = 260;
      lab.height = 520;
      const lo = lab.getContext("2d")!;
      lo.fillStyle = "#000";
      lo.textAlign = "center";
      lo.textBaseline = "middle";
      lo.font = 'bold 27px "Nokia Cellphone FC Small", monospace';
      keys.forEach(([kx, ky], ki) => lo.fillText(KEY_LABELS[ki], kx, ky + 1));
      lo.font = 'bold 17px "Nokia Cellphone FC Small", monospace';
      lo.fillText("OK", 130, 263);
      const labPx = lo.getImageData(0, 0, 260, 520).data;
      for (let by = G / 2; by < 520; by += G) {
        for (let bx = G / 2; bx < 260; bx += G) {
          if (!inRound(bx, by, 18, 10, 224, 500, 46)) continue;
          if (inRound(bx, by, 38, 68, 184, 162, 16)) continue; // LCD
          let a = 0.22 + 0.42 * (1 - (bx + by * 0.55) / (260 + 520 * 0.55));
          let r = 1.05;
          let key: number | undefined;
          if (by > 32 && by < 46 && bx > 98 && bx < 162) { a = 0.95; r = 1.6; }
          if ((bx - 130) ** 2 / 36 ** 2 + (by - 262) ** 2 / 19 ** 2 <= 1) { a = 0.95; r = 1.7; key = NAV; }
          keys.forEach(([kx, ky], ki) => { if ((bx - kx) ** 2 / 25 ** 2 + (by - ky) ** 2 / 15 ** 2 <= 1) { a = 0.9; r = 1.6; key = ki; } });
          if (!inRound(bx, by, 26, 18, 208, 484, 38)) { a = 1; r = 1.7; } // rim
          if (inRound(bx, by, 32, 62, 196, 174, 20) && !inRound(bx, by, 38, 68, 184, 162, 16)) { a = 1; r = 1.5; } // screen bezel
          const x = ox + bx * k, y = oy + by * k;
          if (key !== undefined) {
            // leave a gap where the digit sits so it reads clearly
            let under = false;
            for (let dy = -2; dy <= 2 && !under; dy += 2) for (let dx = -2; dx <= 2 && !under; dx += 2)
              if (labPx[(Math.round(by + dy) * 260 + Math.round(bx + dx)) * 4 + 3] > 90) under = true;
            if (under) continue;
          }
          body.push({ x, y, r: r * k, a, d: (by / 520) * 3.0 + rnd(i++) * 0.6, col: "255,255,255", key });
        }
      }
      // digits on the keys: small dark-blue dots on top of the white key dots
      for (let by = 300; by < 470; by += 2.4) for (let bx = 30; bx < 230; bx += 2.4) {
        const hit = labPx[(Math.round(by) * 260 + Math.round(bx)) * 4 + 3] > 110;
        const inNav = by > 250 && by < 276 && bx > 112 && bx < 148;
        if (!hit && !(inNav && labPx[(Math.round(by) * 260 + Math.round(bx)) * 4 + 3] > 110)) continue;
        let key = -1;
        keys.forEach(([kx, ky], ki) => { if ((bx - kx) ** 2 / 25 ** 2 + (by - ky) ** 2 / 15 ** 2 <= 1) key = ki; });
        body.push({ x: ox + bx * k, y: oy + by * k, r: 1.15 * k, a: 1, d: (by / 520) * 3.0 + 0.4 + rnd(i++) * 0.3, col: "255,255,255", key: key >= 0 ? key : undefined });
      }
      for (let by = 250; by < 276; by += 2.4) for (let bx = 112; bx < 148; bx += 2.4) {
        if (labPx[(Math.round(by) * 260 + Math.round(bx)) * 4 + 3] > 110)
          body.push({ x: ox + bx * k, y: oy + by * k, r: 1.0 * k, a: 1, d: (by / 520) * 3.0 + 0.4 + rnd(i++) * 0.3, col: "255,255,255", key: NAV });
      }
      lcd = { x: ox + 44 * k, y: oy + 74 * k, w: 172 * k, h: 150 * k, step: 3.4 * k };

      // dot text: written left → right
      textDots = [];
      const sample = (lines: { t: string; col: string }[], x0: number, y0: number, maxW: number, step: number, d0: number, span: number) => {
        const cols = Math.max(10, Math.floor(maxW / step));
        const off = document.createElement("canvas");
        const o = off.getContext("2d")!;
        let fs = 18;
        o.font = `${fs}px "Nokia Cellphone FC Small", monospace`;
        const widest = Math.max(...lines.map((l) => o.measureText(l.t).width));
        fs = Math.max(6, Math.floor((fs * (cols - 2)) / widest));
        const lh = Math.round(fs * 1.18);
        off.width = cols;
        off.height = lh * lines.length + 2;
        o.font = `${fs}px "Nokia Cellphone FC Small", monospace`;
        o.textBaseline = "top";
        o.fillStyle = "#000";
        lines.forEach((l, li) => o.fillText(l.t, 1, 1 + li * lh));
        const px = o.getImageData(0, 0, off.width, off.height).data;
        let used = 0;
        for (let yy = 0; yy < off.height; yy++) for (let xx = 0; xx < cols; xx++) {
          if (px[(yy * cols + xx) * 4 + 3] < 110) continue;
          const li = Math.max(0, Math.min(lines.length - 1, Math.floor((yy - 1) / lh)));
          textDots.push({ x: x0 + (xx + 0.5) * step, y: y0 + (yy + 0.5) * step, r: step * 0.4, a: 1, d: d0 + (xx / cols) * span + li * 0.25 + rnd(i++) * 0.08, col: lines[li].col });
          used = Math.max(used, yy);
        }
        return (used + 1) * step;
      };
      // "BUY $BWARDS": a dot pill (faint fill, bright rim) with bright dot letters
      const pill = (x0: number, y0: number, step: number, d0: number) => {
        const label = "BUY $BWARDS";
        const fs = 10, rows = 19;
        const t = document.createElement("canvas").getContext("2d")!;
        t.font = `${fs}px "Nokia Cellphone FC Small", monospace`;
        const cols = Math.ceil(t.measureText(label).width) + 16;
        t.canvas.width = cols;
        t.canvas.height = rows;
        t.font = `${fs}px "Nokia Cellphone FC Small", monospace`;
        t.fillStyle = "#000";
        t.textAlign = "center";
        t.textBaseline = "middle";
        t.fillText(label, cols / 2, rows / 2 + 1);
        const tp = t.getImageData(0, 0, cols, rows).data;
        buyDots = [];
        for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) {
          const cx = xx + 0.5, cy = yy + 0.5;
          if (!inRound(cx, cy, 0, 0, cols, rows, rows / 2)) continue;
          const rim = !inRound(cx, cy, 1.2, 1.2, cols - 2.4, rows - 2.4, rows / 2 - 1.2);
          const ink = tp[(yy * cols + xx) * 4 + 3] > 110;
          buyDots.push({
            x: x0 + cx * step, y: y0 + cy * step,
            r: step * (ink || rim ? 0.42 : 0.3), a: ink ? 1 : rim ? 0.85 : 0.22,
            d: d0 + (xx / cols) * 0.7 + rnd(i++) * 0.08, col: ink ? "255,194,75" : "255,255,255",
          });
        }
        ba!.style.left = `${x0}px`;
        ba!.style.top = `${y0}px`;
        ba!.style.width = `${cols * step}px`;
        ba!.style.height = `${rows * step}px`;
      };
      let xIconX = 0, xIconY = 0, size = 0;
      if (side) {
        const x0 = W * 0.07, maxW = W * 0.5;
        const bigStep = Math.max(5, Math.min(9, W / 210));
        const h1 = sample([{ t: "KEEP HOLDING.", col: "255,255,255" }, { t: "GET REWARDED.", col: "255,194,75" }], x0, 0, maxW, bigStep, 0.3, 2.4);
        // vertically center the big text block
        const top = H * 0.5 - h1 / 2 - H * 0.06;
        textDots.forEach((d) => (d.y += top));
        pill(x0, top + h1 + bigStep * 4, Math.max(3.6, bigStep * 0.58), 3.2);
        const smallStep = Math.max(3, bigStep * 0.42);
        size = Math.max(34, bigStep * 6);
        xIconX = x0;
        xIconY = H - size - Math.max(36, H * 0.06); // bottom-left, away from the headline
        sample([{ t: "FOLLOW", col: "255,255,255" }, { t: "(C) 2026 BWARDS", col: "190,210,255" }], x0 + size + bigStep * 3, xIconY + size * 0.05, maxW * 0.36, smallStep, 3.9, 0.6);
      } else {
        const x0 = W * 0.06, maxW = W * 0.88;
        const st = Math.max(3.4, W / 92);
        const h1 = sample([{ t: "KEEP HOLDING.", col: "255,255,255" }, { t: "GET REWARDED.", col: "255,194,75" }], x0, H * 0.11, maxW, st, 0.3, 2.0);
        // buy pill between the headline and the phone
        const pst = Math.max(2.3, Math.min(3.2, W / 150));
        pill(x0, Math.min(H * 0.11 + h1 + 14, oy - 19 * pst - 8), pst, 3.2);
        // phones/tablets: a bigger 𝕏 centered right under the Nokia, © centered under it
        size = Math.max(52, Math.min(76, W * 0.15));
        xIconX = W / 2 - size / 2;
        xIconY = oy + 520 * k + Math.max(18, H * 0.025);
        const from = textDots.length;
        sample([{ t: "(C) 2026 BWARDS", col: "190,210,255" }], 0, xIconY + size + 14, Math.min(W * 0.8, 360), 3, 3.9, 0.5);
        const mine = textDots.slice(from);
        if (mine.length) {
          const minX = Math.min(...mine.map((d) => d.x)), maxX = Math.max(...mine.map((d) => d.x));
          const shift = W / 2 - (minX + maxX) / 2;
          mine.forEach((d) => (d.x += shift));
        }
      }
      // dot 𝕏 icon next to the text
      xDots = [];
      const off = document.createElement("canvas");
      off.width = off.height = 96;
      const o = off.getContext("2d")!;
      o.scale(4, 4);
      o.fillStyle = "#000";
      o.fill(new Path2D(X_PATH));
      const px = o.getImageData(0, 0, 96, 96).data;
      const stepX = 4;
      for (let yy = 0; yy < 96; yy += stepX) for (let xx = 0; xx < 96; xx += stepX) {
        if (px[(yy * 96 + xx) * 4 + 3] > 120) {
          xDots.push({ x: xIconX + (xx / 96) * size, y: xIconY + (yy / 96) * size, r: Math.max(0.9, size / 40), a: 1, d: 3.6 + (xx / 96) * 0.4 + rnd(i++) * 0.15, col: "255,255,255" });
        }
      }
      xa!.style.left = `${xIconX}px`;
      xa!.style.top = `${xIconY}px`;
      xa!.style.width = xa!.style.height = `${size}px`;
      lastText = "\u0000";
    }

    // LCD: text is drawn small, then sampled into dots
    const lcdOff = document.createElement("canvas");
    let lastText = "";
    function buildLcd(text: string) {
      const cols = Math.floor(lcd.w / lcd.step), rows = Math.floor(lcd.h / lcd.step);
      lcdOff.width = cols;
      lcdOff.height = rows;
      const o = lcdOff.getContext("2d")!;
      o.clearRect(0, 0, cols, rows);
      o.fillStyle = "#000";
      o.textBaseline = "top";
      o.font = `${Math.round(rows * 0.2)}px "Nokia Cellphone FC Small", monospace`;
      o.fillText("bwards", 2, 1);
      o.fillRect(2, Math.round(rows * 0.24), cols - 4, 1);
      o.font = `${Math.round(rows * 0.26)}px "Nokia Cellphone FC Small", monospace`;
      // wrap
      const words = text.split(" ");
      let line = "";
      const ly = Math.round(rows * 0.34);
      const lines: string[] = [];
      for (const w of words) {
        const t = line ? line + " " + w : w;
        if (o.measureText(t).width > cols - 4 && line) { lines.push(line); line = w; } else line = t;
      }
      lines.push(line);
      lines.forEach((ln, li) => o.fillText(ln, 2, ly + li * Math.round(rows * 0.28)));
      const curX = 2 + o.measureText(lines[lines.length - 1]).width + 1;
      const curY = ly + (lines.length - 1) * Math.round(rows * 0.28);
      const px = o.getImageData(0, 0, cols, rows).data;
      lcdDots = [];
      let n = 0;
      for (let ry = 0; ry < rows; ry++) for (let rx = 0; rx < cols; rx++) {
        const on = px[(ry * cols + rx) * 4 + 3] > 90;
        lcdDots.push({
          x: lcd.x + (rx + 0.5) * lcd.step, y: lcd.y + (ry + 0.5) * lcd.step,
          r: on ? lcd.step * 0.42 : lcd.step * 0.3, a: on ? 1 : 0.55,
          d: 2.6 + (ry / rows) * 0.8 + rnd(n++) * 0.2,
          col: on ? "28,40,14" : "205,220,175",
        });
      }
      // cursor block, blinks in draw()
      cursor = { x: lcd.x + curX * lcd.step, y: lcd.y + curY * lcd.step, w: 2, h: Math.round(rows * 0.2) };
    }
    let cursor = { x: 0, y: 0, w: 2, h: 4 };

    // typing state (100ms type / 50ms delete / 2s pause)
    let mi = 0, pos = 0, deleting = false, nextAt = 0, text = "";
    function typeTick(now: number) {
      if (now < nextAt) return;
      const msg = PHONE_MESSAGES[mi];
      if (!deleting) {
        pos++;
        text = msg.slice(0, pos);
        if (pos >= msg.length) { deleting = true; nextAt = now + 2000; } else nextAt = now + 100;
      } else {
        pos--;
        text = msg.slice(0, pos);
        if (pos <= 0) { deleting = false; mi = (mi + 1) % PHONE_MESSAGES.length; }
        nextAt = now + 50;
      }
    }

    const backOut = (t: number) => { const s = 1.7, x = t - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
    let shownAt = -1;
    let raf = 0;
    function dot(d: Dot, t: number, wave: number) {
      const p = Math.min(1, Math.max(0, (t - d.d) / 0.5));
      if (p <= 0) return;
      const sc = backOut(p);
      const r = d.r * sc;
      ctx!.globalAlpha = Math.min(1, d.a * wave) * Math.min(1, p * 2);
      ctx!.fillStyle = `rgb(${d.col})`;
      ctx!.beginPath();
      ctx!.arc(d.x, d.y, Math.max(0.1, r), 0, Math.PI * 2);
      ctx!.fill();
    }
    function draw(now: number) {
      raf = requestAnimationFrame(draw);
      const vis = parseFloat(outro!.style.opacity || "0");
      if (vis < 0.05) { shownAt = -1; return; }
      if (shownAt < 0) { shownAt = now; mi = 0; pos = 0; deleting = false; nextAt = now + 4300; text = ""; lastInput = -1e9; }
      const t = (now - shownAt) / 1000;
      c!.style.pointerEvents = t > 3 ? "auto" : "none";
      if (t > 4.2 && now - lastInput > 4000) typeTick(now);
      if (text !== lastText) { buildLcd(text); lastText = text; }
      ctx!.clearRect(0, 0, W, H);
      // soft glow pass for the bright dots, then the crisp pass
      const tt = now / 1000;
      ctx!.save();
      ctx!.globalCompositeOperation = "lighter";
      for (const d of body) {
        if (d.a < 0.85) continue;
        const p = Math.min(1, Math.max(0, (t - d.d) / 0.5));
        if (p <= 0) continue;
        ctx!.globalAlpha = 0.08 * p;
        ctx!.fillStyle = "#fff";
        ctx!.beginPath();
        ctx!.arc(d.x, d.y, d.r * 3.2, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.restore();
      const pressAge = (now - pressAt) / 1000;
      for (const d of body) {
        const wave = 0.82 + 0.18 * Math.sin(tt * 2 - (d.x + d.y) * 0.02);
        if (d.key !== undefined && d.key === pressedKey && pressAge < 0.35) {
          const e = 1 - pressAge / 0.35;
          dot({ ...d, a: 1, r: d.r * (1 - 0.3 * e), col: e > 0.5 ? "255,226,140" : "255,255,255" }, t, 1);
        } else if (d.key !== undefined && d.key === hoverKey) {
          dot({ ...d, a: Math.min(1, d.a + 0.1) }, t, 1);
        } else dot(d, t, wave);
      }
      for (const d of textDots) dot(d, t, 0.9 + 0.1 * Math.sin(tt * 2.4 - d.x * 0.01));
      for (const d of lcdDots) dot(d, t, 1);
      for (const d of xDots) dot(d, t, 0.85 + 0.15 * Math.sin(tt * 3 - d.y * 0.1));
      for (const d of buyDots) dot(d, t, 0.88 + 0.12 * Math.sin(tt * 3 - d.x * 0.03));
      // blinking cursor, made of dots too
      if (t > 4.2 && Math.floor(now / 400) % 2 === 0) {
        ctx!.globalAlpha = 1;
        ctx!.fillStyle = "rgb(28,40,14)";
        for (let yy = 0; yy < cursor.h; yy++) for (let xx = 0; xx < cursor.w; xx++) {
          ctx!.beginPath();
          ctx!.arc(cursor.x + (xx + 0.5) * lcd.step, cursor.y + (yy + 0.5) * lcd.step, lcd.step * 0.42, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
      ctx!.globalAlpha = 1;
    }

    // ---------- interaction: the keys work ----------
    let pressedKey = -1, pressAt = -1e9, hoverKey = -1, lastInput = -1e9, typed = "";
    const keyAt = (ex: number, ey: number) => {
      const r = c!.getBoundingClientRect();
      const bx = (ex - r.left - ox) / k, by = (ey - r.top - oy) / k;
      if ((bx - 130) ** 2 / 38 ** 2 + (by - 262) ** 2 / 21 ** 2 <= 1) return NAV;
      for (let q = 0; q < 12; q++) {
        const kx = 66 + (q % 3) * 64, ky = 318 + Math.floor(q / 3) * 44;
        if ((bx - kx) ** 2 / 27 ** 2 + (by - ky) ** 2 / 17 ** 2 <= 1) return q;
      }
      return -1;
    };
    function onClick(e: MouseEvent) {
      const q = keyAt(e.clientX, e.clientY);
      if (q < 0) return;
      pressedKey = q;
      pressAt = performance.now();
      lastInput = pressAt;
      if (navigator.vibrate) navigator.vibrate(12);
      if (q === NAV) {
        // next message, typed fresh
        mi = (mi + 1) % PHONE_MESSAGES.length; pos = 0; deleting = false; nextAt = 0; typed = "";
        lastInput = -1e9;
        return;
      }
      const label = KEY_LABELS[q];
      if (label === "*") typed = "";
      else if (label === "#") typed = "HOLD TO EARN";
      else typed = (typed === "HOLD TO EARN" ? "" : typed) + label;
      if (typed.length > 14) typed = typed.slice(-14);
      text = typed || " ";
    }
    function onMove(e: MouseEvent) {
      hoverKey = keyAt(e.clientX, e.clientY);
      c!.style.cursor = hoverKey >= 0 ? "pointer" : "default";
    }
    c.addEventListener("click", onClick);
    c.addEventListener("mousemove", onMove);

    layout();
    document.fonts?.load('20px "Nokia Cellphone FC Small"').then(() => layout()).catch(() => {});
    const onResize = () => layout();
    window.addEventListener("resize", onResize);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      c.removeEventListener("click", onClick);
      c.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="fd-canvas" aria-label="Dot phone: tap the keys" />
      <a ref={xRef} className="fd-x" href="https://x.com" target="_blank" rel="noreferrer" aria-label="Bwards on X" />
      <a ref={buyRef} className="fd-x fd-buy" href={BWARDS_URL} target="_blank" rel="noopener noreferrer" aria-label="Buy $BWARDS on Clanker" />
    </>
  );
}

export default function Page() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current) return;
    return initTidewell(root.current);
  }, []);

  return (
    <div ref={root} className="tw">
      {/* ---------- fixed nav ---------- */}
      <nav className="nav">
        <a href="#top" className="nav-logo" data-go="top" aria-label="Bwards home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" />
          <span>bwards</span>
        </a>
        <div className="nav-cta">
          <CaChip />
        </div>
      </nav>

      {/* ---------- story ---------- */}
      <section id="story" className="story">
        <header className="hero">
          <div className="hl" role="heading" aria-level={1} aria-label="Hold to Earn">
            <div className="hl-row" aria-hidden />
          </div>
          {/* the flying receipt (replaces the paper plane) */}
          <div className="plane" style={{ backgroundImage: 'url("/logo-mark.svg")' }} aria-hidden />
        </header>

        <div className="stage">
          <div className="process">
            <h2 className="p-head">
              <span className="p-line">
                <Pw g>From</Pw> <Pw>holding</Pw>
                <span className="pw chip" aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo-mark.svg" alt="" />
                </span>
                <Pw g>to</Pw> <Pw>rewards</Pw>
              </span>
              <span className="p-line">
                <Pw>built</Pw> <Pw g>on</Pw> <Pw>real</Pw> <Pw>stocks</Pw>
              </span>
            </h2>
            <p className="p-sub">Own Apple, NVIDIA, Tesla and more. Get gift cards every month.</p>
          </div>

          <div className="cards">
            {CARDS.map((_, i) => (
              <Card key={i} i={i} />
            ))}
          </div>

          {/* blue rewards panel (replaces the sky); the floating gift card replaces the camera */}
          <div className="sky">
            <div className="sky-plate" />
            {/* the camera: prints a Bwards card like an instant photo, then we zoom into its lens */}
            <div className="camera">
              <div className="cam-slot">
              <div className="cam-print">
                <div className="rc-head">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo-mark.svg" alt="" />
                  <div>
                    <b>BWARDS</b>
                    <small>HOLDER RECEIPT</small>
                  </div>
                </div>
                <i className="rc-rule" />
                <div className="rc-row"><span>AAPLc</span><span>4.20 ✓</span></div>
                <div className="rc-row"><span>NVDAc</span><span>12.00 ✓</span></div>
                <div className="rc-row"><span>TSLAc</span><span>2.10 ✓</span></div>
                <i className="rc-rule" />
                <div className="rc-row"><span>SOLD</span><span>0.00</span></div>
                <div className="rc-row"><span>LEVEL</span><span>PLUS</span></div>
                <i className="rc-rule" />
                <div className="rc-total"><span>REWARD</span><b>$25.00</b></div>
                <div className="rc-gift">GIFT CARD · READY</div>
                <i className="rc-bar" />
                <div className="rc-thanks">thanks for holding</div>
              </div>
              </div>
              <div className="cam-body" style={{ backgroundImage: `url("${CAMERA_URL}")`, ...cropStyle(CAMERA_CROP) }} />
            </div>
            <div className="flash" aria-hidden />
            <div className="sky-words tl">
              <Sw g>Not</Sw> <Sw g>just</Sw> <Sw>holding</Sw>
            </div>
            <div className="sky-words br">
              <Sw g>Real</Sw> <Sw>rewards</Sw> <Sw g>that</Sw> <Sw>pay</Sw>
            </div>
          </div>

          <div className="blackout" />
        </div>
      </section>

      {/* ---------- manifesto ---------- */}
      <section id="manifesto" className="manifesto">
        <div className="m-stage">
          <div className="track">
            <div className="m-item m-intro">
              <div className="m-row"><W g>Holding</W> <W>should</W></div>
              <div className="m-row"><W>finally</W> <W g>pay.</W></div>
              <span className="m-pop m-tag" style={{ background: "#BFD4FF", top: "-.95em", left: 0, "--r": "-6deg" } as CSSProperties}>bwards</span>
              <span className="m-pop m-tag" style={{ background: "#C9F0DE", top: "-1.1em", left: "3.2em", "--r": "-4deg" } as CSSProperties}>live on base</span>
              <span className="m-pop m-tag" style={{ background: "#FFD8C2", bottom: "-1em", left: ".6em", "--r": "4deg" } as CSSProperties}>no selling needed</span>
            </div>
            <Tile ticker="AAPLc" w="1.1em" r={-12} />
            <W g>Hold</W>
            <span className="m-stack">
              <Label c="#BFD4FF" r={-8} dot>AAPLc</Label>
              <Label c="#D8D4FF" r={6} small>NVDAc · TSLAc · 7 more</Label>
            </span>
            <W>the</W>
            <W>stocks</W>
            <W>you</W>
            <W g>love.</W>
            <W>Hold</W>
            <Label c="#0052FF" r={-6} light dot>$BWARDS</Label>
            <W g>too.</W>
            <Sparkle size=".34em" />
            <Tile ticker="NVDAc" w=".8em" r={8} />
            <W>Every</W>
            <W>month</W>
            <W g>–</W>
            <W g>we</W>
            <W g>print</W>
            <Label c="#FFD8C2" r={-8}>your</Label>
            <Tile ticker="TSLAc" w="1em" r={10} />
            <Tile ticker="METAc" w=".55em" r={-6} />
            <Sparkle size=".34em" />
            <Label c="#C9F0DE" r={3}>receipt</Label>
            <W g>and</W>
            <W g>a</W>
            <Label c="#BFD4FF" r={-10}>gift card</Label>
            <MiniGift w="1.5em" r={-8} value="$25" />
            <W g>Paid</W>
            <W g>for</W>
            <W g>by</W>
            <Label c="#FFC24B" r={-8}>3%</Label>
            <W>of</W>
            <W>every</W>
            <Label c="#0052FF" r={5} light>$BWARDS</Label>
            <W>trade.</W>
            <Sparkle size=".34em" />
            <W>No</W>
            <W>selling.</W>
            <W g>No</W>
            <W g>locking.</W>
            <W>Just</W>
            <W>holding,</W>
            <W g>and</W>
            <W>getting</W>
            <W g>paid</W>
            <W g>with</W>
            <W>bwards.</W>
            <span className="m-spacer" />
          </div>
        </div>
      </section>

      {/* the full stop of "bwards." grows into this and turns the screen white */}
      <div className="dot-burst" aria-hidden />

      {/* ---------- outro: the rules + receipt footer ---------- */}
      <section className="outro" aria-label="How rewards work">
        <div className="outro-inner">
          <DotFooter />
        </div>
      </section>
    </div>
  );
}
