"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

import { CAMERA_CROP, CAMERA_URL, CARDS, cropStyle, logoFor } from "./tidewell/assets";
import { initTidewell } from "./tidewell/engine";

const Arrow = ({ size = "1em" }: { size?: string }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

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

const Label = ({ children, c, r, small, dot }: { children: ReactNode; c: string; r: number; small?: boolean; dot?: boolean }) => (
  <span className={`m-item m-pop m-label ${small ? "small" : "big"}`} style={{ background: c, "--r": `${r}deg` } as CSSProperties}>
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
        <ul className="nav-links">
          <li><a href="#top" data-go="top" className="current">Home</a></li>
          <li><a href="#process" data-go="process">How it works</a></li>
          <li><a href="#process" data-go="process">Clubs</a></li>
          <li><a href="#product" data-go="product">Rewards</a></li>
          <li><a href="#product" data-go="product">Levels</a></li>
          <li><a href="#manifesto" data-go="manifesto">About</a></li>
        </ul>
        <a href="#product" className="nav-btn" data-go="product">
          Get Started <Arrow size="calc(var(--n) * 16px)" />
        </a>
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
            <a href="#product" className="p-btn" data-go="product">
              See All Clubs <Arrow size="1.1em" />
            </a>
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
    </div>
  );
}
