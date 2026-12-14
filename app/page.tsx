"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

import { CAMERA_CROP, CAMERA_URL, CARDS, cropStyle, movie, studioLogo } from "./tidewell/assets";
import { initTidewell } from "./tidewell/engine";
import { Cinema } from "./cinema";


const Sparkle = ({ size }: { size: string }) => (
  <span className="m-item m-pop m-sparkle" style={{ width: size, height: size, "--r": "0deg" } as CSSProperties}>
    <svg viewBox="0 0 20 20" width="100%" height="100%" aria-hidden>
      <path fill="#FFC24B" d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z" />
    </svg>
  </span>
);

/** Mini movie card sticker for the manifesto. */
const Tile = ({ ticker, w, r }: { ticker: string; w: string; r: number }) => (
  <span className="m-item m-pop m-poster" style={{ width: w, "--c": movie(ticker).color, "--r": `${r}deg` } as CSSProperties}>
    <b>{ticker}</b>
  </span>
);

/** Mini PnL card sticker. */
const MiniPnl = ({ w, r, value }: { w: string; r: number; value: string }) => (
  <span className="m-item m-pop m-gift m-pnl" style={{ width: w, "--r": `${r}deg` } as CSSProperties}>
    <small>PNL</small>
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

/** Studio card: one solid brand color with the studio's logo and name. */
function Card({ i }: { i: number }) {
  const c = CARDS[i];
  return (
    <div className="card mv" style={{ "--c": c.color } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`mv-logo ${c.keepColor ? "keep" : ""}`} src={studioLogo(c.slug)} alt={`${c.name} logo`} />
      <span className="mv-name">{c.name}</span>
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
        <a href="#top" className="nav-logo" data-go="top" aria-label="Trailr home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" />
          <span>trailr</span>
        </a>
      </nav>

      {/* ---------- story ---------- */}
      <section id="story" className="story">
        <header className="hero">
          <div className="hl" role="heading" aria-level={1} aria-label="Long or Short">
            <div className="hl-row" aria-hidden />
          </div>
          {/* the flying Trailr mark */}
          <div className="plane" style={{ backgroundImage: 'url("/logo-mark.svg")' }} aria-hidden />
        </header>

        <div className="stage">
          <div className="process">
            <h2 className="p-head">
              <span className="p-line">
                <Pw g>From</Pw> <Pw>watching</Pw>
                <span className="pw chip" aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo-mark.svg" alt="" />
                </span>
                <Pw g>to</Pw> <Pw>trading</Pw>
              </span>
              <span className="p-line">
                <Pw>priced</Pw> <Pw g>on</Pw> <Pw>box</Pw> <Pw>office</Pw>
              </span>
            </h2>
            <p className="p-sub">Go long or short on Avengers, Dune, The Odyssey and more. Perps that move with real ticket sales.</p>
          </div>

          <div className="cards">
            {CARDS.map((_, i) => (
              <Card key={i} i={i} />
            ))}
          </div>

          {/* blue panel: the camera prints a trade ticket */}
          <div className="sky">
            <div className="sky-plate" />
            {/* the camera: prints a Trailr card like an instant photo, then we zoom into its lens */}
            <div className="camera">
              <div className="cam-slot">
              <div className="cam-print tk">
                <div className="tk-band">
                  <span>ADMIT ONE</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/logo-mark.svg" alt="" />
                  <span>ADMIT ONE</span>
                </div>
                <div className="tk-house">TRAILR CINEMAS</div>
                <div className="tk-film">DUNE: PART THREE</div>
                <div className="tk-grid">
                  <div><small>SCREEN</small><b>3</b></div>
                  <div><small>ROW</small><b>F</b></div>
                  <div><small>SEAT</small><b>12</b></div>
                  <div><small>DATE</small><b>12/18</b></div>
                  <div><small>TIME</small><b>7:30P</b></div>
                  <div><small>SIDE</small><b className="up">LONG</b></div>
                </div>
                <i className="tk-perf" />
                <div className="rc-row"><span>LEVERAGE</span><span>5x</span></div>
                <div className="rc-row"><span>OPENING</span><span>$182M</span></div>
                <div className="rc-row"><span>MARK</span><span>$204M</span></div>
                <div className="rc-total"><span>PNL</span><b>+$412</b></div>
                <i className="rc-bar" />
                <div className="rc-thanks">no refunds on flops · enjoy the show</div>
              </div>
              </div>
              <div className="cam-body" style={{ backgroundImage: `url("${CAMERA_URL}")`, ...cropStyle(CAMERA_CROP) }} />
            </div>
            <div className="flash" aria-hidden />
            <div className="sky-words tl">
              <Sw g>Not</Sw> <Sw g>just</Sw> <Sw>watching</Sw>
            </div>
            <div className="sky-words br">
              <Sw g>Real</Sw> <Sw>markets</Sw> <Sw g>on</Sw> <Sw>movies</Sw>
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
              <div className="m-row"><W g>Movies</W> <W>should</W></div>
              <div className="m-row"><W>finally</W> <W g>trade.</W></div>
              <span className="m-pop m-tag" style={{ background: "#BFD4FF", top: "-.95em", left: 0, "--r": "-6deg" } as CSSProperties}>trailr</span>
              <span className="m-pop m-tag" style={{ background: "#C9F0DE", top: "-1.1em", left: "3.2em", "--r": "-4deg" } as CSSProperties}>perps on base</span>
              <span className="m-pop m-tag" style={{ background: "#FFD8C2", bottom: "-1em", left: ".6em", "--r": "4deg" } as CSSProperties}>long or short</span>
            </div>
            <Tile ticker="DUNE3" w=".8em" r={-12} />
            <W g>Pick</W>
            <span className="m-stack">
              <Label c="#BFD4FF" r={-8} dot>$DUNE3</Label>
              <Label c="#D8D4FF" r={6} small>$AVGRS · $ODSY · 9 more</Label>
            </span>
            <W>the</W>
            <W>films</W>
            <W>you</W>
            <W g>believe.</W>
            <W>Go</W>
            <Label c="#C9F0DE" r={-6} dot>long</Label>
            <W g>or</W>
            <Label c="#FFD8C2" r={5}>short.</Label>
            <Sparkle size=".34em" />
            <Tile ticker="AVGRS" w=".6em" r={8} />
            <W>Every</W>
            <W>opening</W>
            <W g>weekend</W>
            <W g>–</W>
            <W g>real</W>
            <Label c="#FFC24B" r={-8}>ticket sales</Label>
            <Tile ticker="ODSY" w=".7em" r={10} />
            <Tile ticker="MARIO" w=".45em" r={-6} />
            <W g>move</W>
            <W>your</W>
            <Label c="#BFD4FF" r={3}>position</Label>
            <MiniPnl w="1.5em" r={-8} value="+38%" />
            <Sparkle size=".34em" />
            <W g>Fees</W>
            <W g>flow</W>
            <W>back</W>
            <W g>to</W>
            <Label c="#0052FF" r={5} light>$BWARDS</Label>
            <W>holders.</W>
            <Sparkle size=".34em" />
            <W>No</W>
            <W>studio.</W>
            <W g>No</W>
            <W g>waiting.</W>
            <W>Just</W>
            <W>calls,</W>
            <W g>and</W>
            <W>trading</W>
            <W g>movies</W>
            <W g>on</W>
            <W>trailr.</W>
            <span className="m-spacer" />
          </div>
        </div>
      </section>

      {/* the full stop of "trailr." grows into this and turns the screen white */}
      <div className="dot-burst" aria-hidden />

      {/* ---------- outro: full-screen trailer player ---------- */}
      <section className="outro" aria-label="Trade movies on Trailr">
        <div className="outro-inner">
          <Cinema />
        </div>
      </section>
    </div>
  );
}
