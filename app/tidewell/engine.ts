import { ICONS, iconSvg } from "./assets";

/* ---------------- math + easing ---------------- */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const eOut = (t: number) => 1 - Math.pow(1 - t, 3);
const eInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t: number, s = 1.15) => {
  const x = t - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const bx = (t: number) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const by = (t: number) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const dx = (t: number) => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (bx(t) - x) / d;
    }
    return by(clamp(t));
  };
}
const eGlide = cubicBezier(0.25, 0.75, 0.2, 1);
/** frame-rate independent chase factor */
const chase = (w: number, dt: number) => 1 - Math.pow(1 - w, dt / 16.67);
const RAD = Math.PI / 180;

type Pose = { x: number; y: number; r: number; s: number; o: number };
const mix = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  r: lerp(a.r, b.r, t),
  s: lerp(a.s, b.s, t),
  o: lerp(a.o, b.o, t),
});

/* ---------------- constants from the spec ---------------- */
const TEXT = "Hold to Earn";
const N_ICONS = 7;
const STEP_T = 0.22;
const MORPH_T0 = 1.9;
const LAND_T = 1.27;
// idle loop at the top — every change goes through the pixel icons:
//   "Hold to Earn" → icons → "Gift Cards" → icons → "Hold to Earn" → …
// letters wiping out make icons pop back; letters wiping in eat them
const WORD2 = "Gift Cards";
const HOLD_A = 2.4;
const HOLD_B = 1.8;
const HOLD_PX = 0.9;
const OUT_STEP = 0.1;
const IN_STEP = 0.14;
const LA = TEXT.length;
const LB = WORD2.length;
const SWAP = HOLD_A + LA * OUT_STEP + HOLD_PX + LB * IN_STEP + HOLD_B + LB * OUT_STEP + HOLD_PX + LA * IN_STEP;

// (t, x% of W, y% of H) — the plane's flight; the landing point is appended at runtime
const FLIGHT: [number, number, number][] = [
  [0.33, -3, 73], [0.45, 4, 71], [0.6, 13, 65], [0.7, 22, 55], [0.8, 31, 44],
  [0.87, 32.5, 47.5], [0.93, 26, 48], [1.0, 21.5, 45], [1.07, 22.5, 51.5], [1.15, 27, 52],
];

const RISE_ORDER = [5, 2, 0, 1, 3, 4];
const RISE_AT = [0.53, 0.6, 0.63, 0.7, 0.8, 0.86];

const SCATTER_D: [number, number, number][] = [
  [0.08, 0.46, -20], [0.2, 0.86, -12], [0.8, 0.84, 14], [0.38, 1.04, -8], [0.92, 0.42, 16], [0.62, 1.04, 9],
];
const SCATTER_M: [number, number, number][] = [
  [0.06, 0.6, -20], [0.45, 0.66, 12], [0.94, 0.6, 16], [0.22, 0.93, -14], [0.72, 0.96, 9], [0.5, 1.3, 0],
];

export function initTidewell(root: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as T;
  const $$ = <T extends Element = HTMLElement>(s: string) => [...root.querySelectorAll(s)] as T[];

  const logo = $(".nav-logo");
  const navBtn = $(".nav-cta");
  const links = $$(".nav-links a");
  const story = $("#story");
  const hero = $(".hero");
  const hl = $(".hl");
  const row = $(".hl-row");
  const plane = $(".plane");
  const processEl = $(".process");
  const cardsEl = $(".cards");
  const cards = $$(".card");
  const sky = $(".sky");
  const plate = $(".sky-plate");
  const camera = $(".camera");
  const blackout = $(".blackout");
  const flash = $(".flash");
  const manifesto = $("#manifesto");
  const track = $(".track");
  const burst = $(".dot-burst");
  const outro = $(".outro");
  const outroInner = $(".outro-inner");

  /* ---------- headline: letters + icons ---------- */
  const chars = [...TEXT].map((c) => {
    const s = document.createElement("span");
    s.className = "hl-ch";
    s.textContent = c;
    row.appendChild(s);
    return s;
  });
  const chars2 = [...WORD2].map((c) => {
    const s = document.createElement("span");
    s.className = "hl-ch";
    s.textContent = c;
    row.appendChild(s);
    return s;
  });
  let charW2: number[] = [];
  const icons = ICONS.map((rows) => {
    const s = document.createElement("span");
    s.className = "hl-ic";
    const i = document.createElement("i");
    i.innerHTML = iconSvg(rows);
    s.appendChild(i);
    row.appendChild(s);
    return s;
  });

  /* ---------- manifesto: split words into characters ---------- */
  $$(".m-word").forEach((w) => {
    const text = w.textContent ?? "";
    w.textContent = "";
    [...text].forEach((c, i) => {
      const s = document.createElement("span");
      s.className = "mc";
      s.textContent = c;
      s.style.transitionDelay = `${i * 35}ms`;
      w.appendChild(s);
    });
  });
  const mItems = [...track.children] as HTMLElement[];
  const mRevealed = new Set<HTMLElement>();

  /* ---------- reveal delays ---------- */
  $$(".process .pw").forEach((w, i) => (w.style.transitionDelay = `${i * 0.11}s`));
  const skyDelays = [0, 0.12, 0.24, 0.45, 0.57, 0.69, 0.81];
  $$(".sky .sw").forEach((w, i) => (w.style.transitionDelay = `${skyDelays[i] ?? 0}s`));

  /* ---------- sizes ---------- */
  let W = 0, H = 0, mobile = false, n = 1, u = 1, hfs = 0, ic = 0, cw = 0, navH = 0, camW = 0;
  let charW: number[] = [];
  let storyTop = 0, storyH = 0, mTop = 0, mH = 0, trackW = 0, outroExtra = 0;
  let itemLeft: number[] = [];

  function measure() {
    W = window.innerWidth;
    H = window.innerHeight;
    mobile = W < 820 && W < H * 1.1;
    document.body.classList.toggle("mobile", mobile);
    u = Math.min(W / 1440, H / 800);
    n = mobile ? Math.min(1, W / 560) : clamp(W / 1440, 0.62, 1.25);
    hfs = mobile ? Math.min(W * 0.12, H * 0.09) : Math.min(W * 0.074, H * 0.135);
    ic = hfs * 0.62;
    // "From holding to rewards" block: 10% bigger than the base spec
    const pfs = 1.1 * (mobile ? Math.min(W * 0.085, 40) : Math.min(W * 0.0335, H * 0.062));
    const sfs = mobile ? Math.min(W * 0.09, 44) : Math.min(W * 0.042, H * 0.078);
    const mfs = mobile ? Math.min(W * 0.11, H * 0.075) : Math.min(W * 0.05, H * 0.1);
    const camw = mobile ? Math.min(W * 0.52, H * 0.29) : Math.min(W * 0.17, H * 0.32);
    camW = camw;
    cw = mobile ? Math.min(W * 0.3, H * 0.2) : Math.min(W / 1440, H / 780) * 218;
    navH = n * 86;
    const st = document.documentElement.style;
    st.setProperty("--u", String(u));
    st.setProperty("--n", String(n));
    st.setProperty("--hfs", `${hfs}px`);
    st.setProperty("--ic", `${ic}px`);
    st.setProperty("--pfs", `${pfs}px`);
    st.setProperty("--sfs", `${sfs}px`);
    st.setProperty("--mfs", `${mfs}px`);
    st.setProperty("--camw", `${camw}px`);
    cardsEl.style.setProperty("--cw", String(cw));

    charW = chars.map((c) => c.getBoundingClientRect().width);
    charW2 = chars2.map((c) => c.getBoundingClientRect().width);
    // virtual layout (the page itself never scrolls): story = 16 screens, manifesto = 9.5 screens
    storyTop = 0;
    storyH = H * 16;
    mTop = storyH;
    mH = H * 9.5;
    trackW = track.scrollWidth;
    outroExtra = Math.max(0, outroInner.scrollHeight - H);
    itemLeft = mItems.map((el) => el.offsetLeft);
    layoutHeadline(shownLetters, iconsLeft, false);
  }

  /* ---------- headline layout ---------- */
  let shownLetters = 0;
  let iconsLeft = N_ICONS;
  // which word the icons are morphing into: 0 = "Hold to Earn", 1 = "Gift Cards"
  let wi = 0;
  const curChars = () => (wi ? chars2 : chars);
  const curW = () => (wi ? charW2 : charW);
  const curText = () => (wi ? WORD2 : TEXT);
  function groupWidth(nl: number, m: number) {
    const g = ic * 0.2;
    const cw = curW();
    let w = 0;
    for (let k = 0; k < nl; k++) w += cw[k] ?? 0;
    if (m > 0) w += (nl > 0 ? 1.6 * g : 0) + m * ic + (m - 1) * g;
    return w;
  }
  function layoutHeadline(nl: number, m: number, animate = true) {
    const g = ic * 0.2;
    let x = -groupWidth(nl, m) / 2;
    const cw = curW();
    curChars().forEach((c, k) => {
      c.style.transition = animate ? "" : "none";
      if (k < nl) {
        c.style.transform = `translate(${x}px, -50%)`;
        x += cw[k] ?? 0;
      } else if (k === nl) {
        c.style.transform = `translate(${x}px, -50%)`;
      }
    });
    if (m > 0 && nl > 0) x += 1.6 * g;
    icons.forEach((el, j) => {
      el.style.transition = animate ? "" : "none";
      if (j >= N_ICONS - m) {
        el.style.transform = `translate(${x}px, -50%)`;
        x += ic + g;
      }
    });
  }
  const firstIconPos = () => ({ x: W / 2 - groupWidth(0, N_ICONS) / 2 + ic / 2, y: H * 0.41 });

  /* ---------- poses ---------- */
  const step = (R: number) => 2 * Math.asin(clamp((1.05 * cw) / (2 * R), -1, 1));
  const hidden = (): Pose => ({ x: W * 0.5, y: H * 1.4, r: 0, s: 1, o: 0 });

  function fanPose(i: number, t: number): Pose {
    if (i > 5) return hidden();
    let p: Pose;
    if (mobile) {
      const R = W * 1.35, th = (i - 2.5) * step(R), cx = W * 0.5, cy = H * 0.86 + R;
      p = { x: cx + R * Math.sin(th), y: cy - R * Math.cos(th) + cw * 0.2, r: th / RAD, s: 1, o: 1 };
    } else {
      const R = (1250 * W) / 1440, th = (i - 2.5) * step(R), cx = W * 0.55, cy = H * 0.86 + R;
      p = { x: cx + R * Math.sin(th) - W * 0.02, y: cy - R * Math.cos(th), r: th / RAD, s: 1, o: 1 };
    }
    // load: rise from below the screen
    const start = RISE_AT[RISE_ORDER.indexOf(i)];
    const k = reduced ? 1 : clamp((t - start) / 0.7);
    if (k < 1) {
      const e = backOut(k);
      p = { ...p, y: lerp(H + cw * 1.2, p.y, e), r: lerp(p.r + 8, p.r, e), o: k > 0 ? 1 : 0 };
    }
    return p;
  }
  function pilePose(i: number, o = 1): Pose {
    return {
      x: W * 0.5 + ((i % 3) - 1) * cw * 0.08,
      y: H * 0.62 + (((i * 7) % 5) - 2) * cw * 0.04,
      r: (i % 2 ? -1 : 1) * (4 + i * 1.3),
      s: 1,
      o,
    };
  }
  function scatterPose(i: number): Pose {
    if (i > 5) return pilePose(i, 0);
    const [fx, fy0, r] = (mobile ? SCATTER_M : SCATTER_D)[i];
    const fy = H < 500 && fy0 < 0.1 ? fy0 + 0.08 : fy0;
    return { x: W * fx, y: H * fy, r, s: 1, o: 1 };
  }
  function wheelPose(i: number, rot: number): Pose {
    const R = mobile ? W * 1.2 : (900 * W) / 1440;
    const cx = W * 0.5, cy = (mobile ? H * 0.76 : H * 0.82) + R;
    const slot = (((i + rot) % 12) + 12) % 12 - 5.5;
    const a = slot * step(R);
    const deg = a / RAD;
    return { x: cx + R * Math.sin(a), y: cy - R * Math.cos(a), r: deg, s: 1, o: clamp((62 - Math.abs(deg)) / 4) };
  }

  const shown: Pose[] = cards.map(() => hidden());
  const target: Pose[] = cards.map(() => hidden());

  /* ---------- scroll state ---------- */
  // virtual scroll: wheel / touch / keys move `ty`; `sy` glides after it. The page never moves.
  let ty = 0;
  let sy = 0;
  let skyShown = 0;
  let processIn = false;
  let skyWordsIn = false;

  // story → manifesto → dot burst (1.2 screens) → outro fade (0.4) → outro content
  const maxScroll = () => mTop + mH - H + H * 1.6 + outroExtra;
  const move = (d: number) => (ty = clamp(ty + d, 0, maxScroll()));
  function onWheel(e: WheelEvent) {
    if (e.ctrlKey) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * H : e.deltaY;
    move(d);
  }
  // touch: drag moves the story; a flick keeps going with momentum
  let touchY = 0, touchV = 0, touchT = 0;
  function onTouchStart(e: TouchEvent) {
    touchY = e.touches[0].clientY;
    touchV = 0;
    touchT = performance.now();
  }
  function onTouchMove(e: TouchEvent) {
    e.preventDefault();
    const y = e.touches[0].clientY;
    const now = performance.now();
    const d = (touchY - y) * 2.2;
    touchV = d / Math.max(1, now - touchT);
    touchY = y;
    touchT = now;
    move(d);
  }
  function onTouchEnd() {
    move(touchV * 260);
    touchV = 0;
  }
  function onKey(e: KeyboardEvent) {
    const step = H * 0.6;
    if (["ArrowDown", "PageDown", " "].includes(e.key)) move(step);
    else if (["ArrowUp", "PageUp"].includes(e.key)) move(-step);
    else if (e.key === "Home") ty = 0;
    else if (e.key === "End") ty = maxScroll();
    else return;
    e.preventDefault();
  }
  function goTo(where: string) {
    const span = storyH - H;
    ty =
      where === "process" ? storyTop + 0.2 * span :
      where === "product" ? storyTop + 0.74 * span :
      where === "manifesto" ? mTop : 0;
  }
  function onClick(e: MouseEvent) {
    const a = (e.target as HTMLElement).closest("[data-go]") as HTMLElement | null;
    if (!a) return;
    e.preventDefault();
    goTo(a.dataset.go ?? "top");
  }

  

  /* ---------- timeline + frame ---------- */
  const t0 = performance.now();
  let last = t0;
  let raf = 0;
  let loopT0 = -1;
  const popped = new Set<number>();

  function intro(t: number) {
    logo.style.opacity = String(eOut(clamp((t - 0.15) / 0.2)));
    navBtn.style.clipPath = `inset(0 0 0 ${(1 - eOut(clamp((t - 0.23) / 0.19))) * 100}%)`;
    links.forEach((a, i) => {
      const e = eOut(clamp((t - (0.2 + i * 0.03)) / 0.22));
      a.style.opacity = String(e);
      a.style.transform = `translateY(${(1 - e) * 6}px)`;
    });

    // paper plane
    const size = u * 62;
    if (t >= 0.33 && t < 1.33) {
      const land = firstIconPos();
      const pts = [...FLIGHT.map(([tt, x, y]) => [tt, (x / 100) * W, (y / 100) * H]), [LAND_T, land.x, land.y]];
      let x = land.x, y = land.y, ang = 0, sc = 1, op = 1;
      if (t < LAND_T) {
        let k = 0;
        while (k < pts.length - 2 && t > pts[k + 1][0]) k++;
        const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
        const s = clamp((t - p1[0]) / (p2[0] - p1[0]));
        const cr = (a: number, b: number, c: number, d: number, s: number) =>
          0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (-a + 3 * b - 3 * c + d) * s * s * s);
        const crd = (a: number, b: number, c: number, d: number, s: number) =>
          0.5 * ((-a + c) + 2 * (2 * a - 5 * b + 4 * c - d) * s + 3 * (-a + 3 * b - 3 * c + d) * s * s);
        x = cr(p0[1], p1[1], p2[1], p3[1], s);
        y = cr(p0[2], p1[2], p2[2], p3[2], s);
        ang = Math.atan2(crd(p0[2], p1[2], p2[2], p3[2], s), crd(p0[1], p1[1], p2[1], p3[1], s)) / RAD + 18;
      } else {
        const k = clamp((t - LAND_T) / 0.06);
        sc = lerp(1, 0.6, k);
        op = 1 - k;
        ang = 18;
      }
      plane.style.opacity = String(op);
      plane.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${ang}deg) scale(${sc})`;
    } else {
      plane.style.opacity = "0";
    }

    // icons pop in
    const popAt = (j: number) => (j === 0 ? LAND_T : LAND_T + 0.03 + (j - 1) * 0.07);
    icons.forEach((el, j) => {
      if (!popped.has(j) && t >= popAt(j)) {
        popped.add(j);
        el.classList.add("on", "pop");
      }
    });

    // icon → letter morph builds "Hold to Earn" once; then, while the page sits at the top,
    // it loops "Hold to Earn" → icons → "Gift Cards" → icons → "Hold to Earn"
    const L = TEXT.length;
    const tBuilt = MORPH_T0 + (L - 1) * STEP_T + 0.4;
    const want = t >= MORPH_T0 ? Math.min(L, Math.floor((t - MORPH_T0) / STEP_T) + 1) : 0;
    if (t > tBuilt) {
      if (sy > 4) {
        loopT0 = -1;
      } else {
        if (loopT0 < 0) loopT0 = t;
        let c = (t - loopT0) % SWAP;
        if (c < HOLD_A) show(0, LA);
        else if ((c -= HOLD_A) < LA * OUT_STEP) show(0, LA - 1 - Math.floor(c / OUT_STEP));
        else if ((c -= LA * OUT_STEP) < HOLD_PX) show(0, 0);
        else if ((c -= HOLD_PX) < LB * IN_STEP) show(1, Math.floor(c / IN_STEP) + 1);
        else if ((c -= LB * IN_STEP) < HOLD_B) show(1, LB);
        else if ((c -= HOLD_B) < LB * OUT_STEP) show(1, LB - 1 - Math.floor(c / OUT_STEP));
        else if ((c -= LB * OUT_STEP) < HOLD_PX) show(1, 0);
        else show(0, Math.min(LA, Math.floor((c - HOLD_PX) / IN_STEP) + 1));
        return;
      }
      show(0, L);
      return;
    }
    setLetters(clamp(want, 0, L));
  }

  /** Show `n` letters of word `w`; switching words first folds the current one back into icons. */
  function show(w: number, n: number) {
    if (w !== wi) {
      setLetters(0);
      wi = w;
    }
    setLetters(n);
  }

  /** Move the headline to `target` letters shown: letters wipe in/out, icons get eaten or pop back. */
  function setLetters(target: number) {
    if (target === shownLetters) return;
    const text = curText();
    const chars = curChars();
    const letters = text.replace(/ /g, "").length;
    const iconsFor = (nl: number) => Math.ceil((N_ICONS * text.slice(nl).replace(/ /g, "").length) / letters);
    while (shownLetters < target) {
      const k = shownLetters;
      chars[k].classList.remove("hide");
      chars[k].classList.add("show");
      const m = iconsFor(k + 1);
      for (let j = N_ICONS - iconsLeft; j < N_ICONS - m; j++) icons[j].classList.add("eat");
      iconsLeft = m;
      shownLetters = k + 1;
    }
    while (shownLetters > target) {
      const k = shownLetters - 1;
      chars[k].classList.remove("show");
      chars[k].classList.add("hide");
      const m = iconsFor(k);
      for (let j = N_ICONS - m; j < N_ICONS - iconsLeft; j++) {
        const el = icons[j];
        el.classList.remove("eat", "pop");
        void el.offsetWidth; // restart the pop animation
        el.classList.add("on", "pop");
      }
      iconsLeft = m;
      shownLetters = k;
    }
    layoutHeadline(shownLetters, iconsLeft, true);
  }

  function finishIntro() {
    logo.style.opacity = "1";
    navBtn.style.clipPath = "none";
    links.forEach((a) => (a.style.opacity = "1"));
    icons.forEach((el) => el.classList.add("eat"));
    chars2.forEach((c) => c.classList.remove("show"));
    wi = 0;
    chars.forEach((c) => {
      c.classList.add("show");
      c.style.clipPath = "none";
    });
    shownLetters = TEXT.length;
    iconsLeft = 0;
    layoutHeadline(shownLetters, 0, false);
  }

  function frame(now: number) {
    const dt = Math.min(64, now - last);
    last = now;
    const t = (now - t0) / 1000;
    if (!reduced) intro(t);

    // smoothed virtual scroll
    sy = reduced ? ty : sy + (ty - sy) * chase(0.14, dt);
    if (Math.abs(ty - sy) < 0.1) sy = ty;

    // place the layers: hero slides off the top, story unpins at its end, manifesto slides up and pins
    hero.style.transform = `translate3d(0, ${-Math.min(sy, H + 2)}px, 0)`;
    story.style.transform = `translate3d(0, ${-Math.min(H + 2, Math.max(0, sy - (storyH - H)))}px, 0)`;
    manifesto.style.transform = `translate3d(0, ${Math.min(H + 2, Math.max(0, mTop - sy))}px, 0)`;

    const span = Math.max(1, storyH - H);
    const p = clamp((sy - storyTop) / span);

    // hero headline fades before it reaches the nav (hero scrolls natively)
    const hlTop = storyTop - sy + H * 0.41 - hfs / 2;
    hl.style.opacity = String(clamp((hlTop - (navH + 0.55 * hfs)) / (1.35 * hfs)));

    // cards
    const e1 = eInOut(clamp((p - 0.004) / (0.085 - 0.004)));
    const e2 = eInOut(clamp((p - 0.21) / 0.1));
    const e3 = eGlide(clamp((p - 0.31) / 0.1));
    const rot = -3 * eInOut(clamp((p - 0.41) / 0.16));
    cards.forEach((el, i) => {
      let pose = fanPose(i, reduced ? 99 : t);
      if (e1 > 0) pose = mix(pose, scatterPose(i), e1);
      if (e2 > 0) pose = mix(pose, pilePose(i), e2);
      if (e3 > 0) pose = mix(pose, wheelPose(i, rot), e3);
      target[i] = pose;
      const d = shown[i];
      if (p < 0.002 || reduced) {
        shown[i] = { ...pose };
      } else {
        const k = chase(0.14 + (i % 4) * 0.02, dt);
        shown[i] = mix(d, pose, k);
      }
      const s = shown[i];
      el.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg) scale(${s.s})`;
      el.style.opacity = String(clamp(s.o));
    });

    // process block
    const po = clamp((p - 0.05) / 0.025);
    processEl.style.opacity = String(po);
    if (p < 0.05 && processIn) {
      processIn = false;
      processEl.classList.remove("in");
    } else if (p > 0.078 && !processIn) {
      processIn = true;
      processEl.classList.add("in");
    }

    // sky panel (gated on the wheel finishing and all cards settling)
    // no waiting: the panel follows the scroll directly (only lightly smoothed)
    const skyTarget = clamp((p - 0.55) / 0.11);
    skyShown += (skyTarget - skyShown) * chase(0.3, dt);
    if (Math.abs(skyTarget - skyShown) < 0.0005) skyShown = skyTarget;
    const se = eInOut(skyShown);
    const visible = skyShown > 0.001;
    sky.style.visibility = visible ? "visible" : "hidden";
    // the window hugs the camera (2× its size, centered on it) while it's small,
    // then in the second half of the opening it expands to full screen
    const camBase = lerp(0.15, 0.82, se);
    const camTopPct = lerp(mobile ? 44 : 40, 51, se);
    const camPxW = camW * camBase;
    const camPxH = camPxW / 1.094;
    const winW = Math.min(W, 2 * camPxW);
    const winH = Math.min(H, 2 * camPxH);
    const cx = W / 2;
    const cy = (H * camTopPct) / 100;
    const k = eInOut(clamp((skyShown - 0.45) / 0.55));
    const iTop = lerp(Math.max(0, cy - winH / 2), 0, k);
    const iBot = lerp(Math.max(0, H - (cy + winH / 2)), 0, k);
    const iSide = lerp(Math.max(0, cx - winW / 2), 0, k);
    const rad = lerp(Math.min(24, camPxW * 0.12), 0, k);
    sky.style.clipPath = `inset(${iTop}px ${iSide}px ${iBot}px ${iSide}px round ${rad}px)`;
    const ps = 1.18 - 0.18 * se;
    plate.style.transform = `scale(${ps})`;
    if (skyShown > 0.995 && !skyWordsIn) {
      skyWordsIn = true;
      sky.classList.add("words-in");
    } else if (skyShown < 0.5 && skyWordsIn) {
      skyWordsIn = false;
      sky.classList.remove("words-in");
    }

    // camera: grows with the panel, yaws + bobs, takes the picture (flash), prints the trade ticket,
    // then zooms into its lens; it fades out as the navy fades in so the manifesto follows right away
    const yaw = -10 + 20 * clamp((p - 0.68) / 0.14);
    const bob = reduced ? 0 : Math.sin(t * 1.6) * 6 * n;
    const shot = clamp(1 - Math.abs(p - 0.715) / 0.012); // flash peak
    const kick = shot * 4 * n; // shutter kick
    const eject = eGlide(clamp((p - 0.73) / 0.085));
    const q = Math.pow(clamp((p - 0.86) / 0.11), 1.6) * clamp((skyShown - 0.9) / 0.1);
    // starts small with the panel, then grows in to full size
    const camScale = (camBase + 0.18 * eOut(clamp((p - 0.64) / 0.06))) * (1 + q * q * 28);
    // centered in the window while small, then settles to its full-screen spot
    camera.style.top = `${camTopPct}%`;
    camera.style.transform = `translate(-50%, -50%) translateY(${bob + kick}px) perspective(900px) rotateY(${yaw}deg) scale(${camScale})`;
    camera.style.setProperty("--eject", eject.toFixed(4));
    camera.style.opacity = String(1 - clamp((q - 0.35) / 0.4));
    flash.style.opacity = String(shot * shot);
    blackout.style.opacity = String(clamp((q - 0.3) / 0.45));

    // manifesto
    const mSpan = Math.max(1, mH - H);
    const mp = clamp((sy - mTop) / mSpan);
    const x = lerp(W * (mobile ? 0.08 : 0.06), -(trackW - W * 0.9), mp);
    track.style.transform = `translate(${x}px, -50%)`;
    if (mTop - sy < H || reduced) {
      const edge = W * (mobile ? 0.92 : 0.86);
      mItems.forEach((el, i) => {
        if (!mRevealed.has(el) && (reduced || itemLeft[i] + x < edge)) {
          mRevealed.add(el);
          el.classList.add("m-in");
        }
      });
    }

    // the final full stop grows into a white circle that floods the screen, then the outro fades in
    const mEnd = mTop + mH - H;
    const z = clamp((sy - mEnd) / (H * 1.2));
    if (z > 0) {
      const dots = track.querySelectorAll(".mc");
      const dot = dots[dots.length - 1] as HTMLElement;
      const r = dot.getBoundingClientRect();
      const d = Math.max(6, r.width * 0.5);
      const cxD = r.left + r.width / 2;
      const cyD = r.bottom - r.height * 0.24;
      const need = (2.2 * Math.hypot(W, H)) / d;
      burst.style.width = burst.style.height = `${d}px`;
      burst.style.transform = `translate(${cxD - d / 2}px, ${cyD - d / 2}px) scale(${lerp(1, need, Math.pow(z, 2.4))})`;
      burst.style.opacity = "1";
    } else {
      burst.style.opacity = "0";
    }
    const fo = clamp((sy - mEnd - H * 1.2) / (H * 0.4));
    outro.style.opacity = String(fo);
    outro.style.visibility = fo > 0 ? "visible" : "hidden";
    outroInner.style.transform = `translate3d(0, ${-clamp(sy - mEnd - H * 1.6, 0, outroExtra)}px, 0)`;

    // nav style over dark areas
    const darkNav = p > 0.985 || mTop - sy <= navH;
    document.body.classList.toggle("dark-nav", darkNav);

    raf = requestAnimationFrame(frame);
  }

  /* ---------- boot ---------- */
  measure();
  layoutHeadline(0, N_ICONS, false);
  if (reduced) finishIntro();
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  fontsReady.then(() => measure());

  const onResize = () => measure();
  window.addEventListener("resize", onResize);
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onTouchEnd);
  window.addEventListener("keydown", onKey);
  root.addEventListener("click", onClick);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("keydown", onKey);
    root.removeEventListener("click", onClick);
    document.body.classList.remove("dark-nav", "mobile");
    row.innerHTML = "";
  };
}
