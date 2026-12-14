"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Official trailers for films that haven't opened yet, each from the studio's own YouTube
 * channel, in release order. A film drops off the list once its release date has passed.
 */
const TRAILERS = [
  { id: "Wb8Tq_HD4E8", title: "Avengers: Doomsday", studio: "Marvel Studios", release: "2026-12-18" },
  { id: "uJqaGLmZpGo", title: "Dune: Part Three", studio: "Warner Bros.", release: "2026-12-18" },
  { id: "lbnbHkpQRPw", title: "Sonic the Hedgehog 4", studio: "Paramount", release: "2027-03-19" },
  { id: "7-H5jiGZeTM", title: "Godzilla x Kong: Supernova", studio: "Warner Bros.", release: "2027-03-26" },
  { id: "XP4GCk7IcuY", title: "Not Alone", studio: "Illumination", release: "2027-04-16" },
  { id: "M34P44nuRRc", title: "How to Train Your Dragon 2", studio: "Universal", release: "2027-06-11" },
  { id: "pDFKv81BxFU", title: "Spider-Man: Beyond the Spider-Verse", studio: "Sony Pictures", release: "2027-06-18" },
  { id: "Swiz1XyfhcI", title: "Shrek 5", studio: "DreamWorks", release: "2027-06-30" },
];
type Trailer = (typeof TRAILERS)[number];

const YT = "https://www.youtube-nocookie.com";
const thumb = (id: string, q: "mqdefault" | "hqdefault" | "maxresdefault" = "mqdefault") => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
const X_PATH = "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";

const clock = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

/** Not out yet: release day (7pm local) is still ahead of `now`. */
const upcoming = (release: string, now: number) => new Date(`${release}T19:00:00`).getTime() > now;

/**
 * The footer: a full-screen trailer with a player-style overlay — a big play button, the upcoming trailers, title, sound toggle and progress bar.
 * The video only loads while the footer is on screen, starts muted, and rolls to the next
 * trailer when one ends.
 */
export function Cinema() {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [on, setOn] = useState(false);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  // YouTube draws its own big play/pause overlay (always on phones, and whenever it's paused).
  // The video only shows once it has been playing for a moment; otherwise its poster covers it.
  const [live, setLive] = useState(false);
  const liveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState({ cur: 0, dur: 0 });
  const [now, setNow] = useState(0); // 0 until mounted: the clock is read only in the browser
  // before the clock is read (prerender), show the whole list; after, only films not yet out
  const list: Trailer[] = (now && TRAILERS.filter((x) => upcoming(x.release, now))) || TRAILERS;
  const shown = list.length ? list : TRAILERS;
  const t = shown[idx % shown.length];
  const next = [1, 2, 3].map((k) => shown[(idx + k) % shown.length]);

  const pick = (i: number) => {
    clearTimeout(liveTimer.current);
    setLive(false);
    setIdx((i + shown.length) % shown.length);
    setPlaying(true);
    setTime({ cur: 0, dur: 0 });
  };
  const send = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), YT);

  // The scroll engine fades the footer in by opacity: play only while it is showing.
  useEffect(() => {
    const outro = root.current?.closest(".outro") as HTMLElement | null;
    if (!outro) return;
    const mo = new MutationObserver(() => setOn(parseFloat(outro.style.opacity || "0") > 0.5));
    mo.observe(outro, { attributes: true, attributeFilter: ["style"] });
    // focusing a button in here makes the browser scroll the clipped page wrapper; keep it pinned
    const box = (outro.closest(".tw") as HTMLElement | null) ?? outro;
    const pin = () => {
      if (box.scrollTop || box.scrollLeft) box.scrollTo(0, 0);
    };
    box.addEventListener("scroll", pin);
    return () => {
      mo.disconnect();
      box.removeEventListener("scroll", pin);
    };
  }, []);

  // read the clock in the browser (and once a minute) so released films drop off
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  // Player events: progress, play state, and "ended" (state 0) → next trailer.
  useEffect(() => {
    if (!on) return;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== YT || e.source !== frame.current?.contentWindow) return;
      let d: { event?: string; info?: number | { playerState?: number; currentTime?: number; duration?: number } } | null = null;
      try {
        d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const info = d?.info;
      let state: number | undefined;
      if (d?.event === "onStateChange" && typeof info === "number") state = info;
      if (d?.event === "infoDelivery" && info && typeof info === "object") {
        state = info.playerState;
        if (typeof info.currentTime === "number" || typeof info.duration === "number") {
          setTime((p) => ({ cur: info.currentTime ?? p.cur, dur: info.duration || p.dur }));
        }
      }
      if (state === 1 || state === 2 || state === 0) clearTimeout(liveTimer.current);
      if (state === 1) {
        const touch = window.matchMedia("(pointer: coarse)").matches;
        liveTimer.current = setTimeout(() => setLive(true), touch ? 3200 : 400);
      } else if (state === 2 || state === 0) setLive(false);
      if (state === 0) {
        setIdx((i) => i + 1); // wraps when read
        setPlaying(true);
        setTime({ cur: 0, dur: 0 });
      }
      else if (state === 1) setPlaying(true);
      else if (state === 2) setPlaying(false);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [on]);

  const onLoad = () => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), YT);
    if (!muted) setTimeout(() => send("unMute"), 400);
  };
  const togglePlay = () => {
    if (playing) {
      clearTimeout(liveTimer.current);
      setLive(false);
    }
    send(playing ? "pauseVideo" : "playVideo");
    setPlaying(!playing);
  };
  const toggleSound = () => {
    send(muted ? "unMute" : "mute");
    setMuted(!muted);
  };
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!time.dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    const s = ((e.clientX - r.left) / r.width) * time.dur;
    send("seekTo", [s, true]);
    setTime((p) => ({ ...p, cur: s }));
  };

  return (
    <div ref={root} className={`cine ${on ? "on" : ""}`}>
      {/* the trailer, cropped to fill the screen */}
      <div className="cine-bg" style={{ backgroundImage: `url("${thumb(t.id, "maxresdefault")}"), url("${thumb(t.id, "hqdefault")}")` }}>
        {on && (
          <iframe
            ref={frame}
            key={t.id}
            src={`${YT}/embed/${t.id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
            title={`${t.title} trailer`}
            allow="autoplay; encrypted-media; picture-in-picture"
            className={live ? "live" : ""}
            tabIndex={-1}
            onLoad={onLoad}
          />
        )}
      </div>
      <div className="cine-shade" aria-hidden />

      {/* top bar */}
      <header className="cine-top">
        <div className="cine-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" />
          <span>trailr</span>
        </div>
        <a className="cine-x" href="https://x.com/bwardsdotfun" target="_blank" rel="noreferrer">
          Follow
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
            <path fill="currentColor" d={X_PATH} />
          </svg>
        </a>
      </header>

      <button type="button" className="cine-play" aria-label={playing ? "Pause trailer" : "Play trailer"} onClick={togglePlay}>
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
        )}
      </button>

      {/* upcoming trailers */}
      <div className="cine-next">
        <div className="cine-next-head">
          <p>Up next on <br />the big screen</p>
          <span>Trailers</span>
        </div>
        <div className="cine-thumbs">
          {next.map((n) => (
            <button key={n.id} type="button" onClick={() => pick(shown.indexOf(n))} aria-label={`Play ${n.title} trailer`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(n.id)} alt="" />
              <span>{n.title}</span>
            </button>
          ))}
          <button type="button" className="more" onClick={() => pick(idx + 4)} aria-label="More trailers">
            {Math.max(1, shown.length - 4)}+
          </button>
        </div>
      </div>

      {/* title */}
      <div className="cine-title">
        <h2 key={t.id}>{t.title}</h2>
        <dl>
          <div><dt>studio</dt><dd>{t.studio}</dd></div>
          <div><dt>release</dt><dd>{new Date(`${t.release}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</dd></div>
        </dl>
      </div>

      <button type="button" className="cine-sound" onClick={toggleSound} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
        {muted ? (
          <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9h4l5-4v14l-5-4H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" /></svg>
        )}
      </button>

      <div className="cine-progress">
        <div className="times">
          <span>{clock(time.cur)}</span>
          <span>{clock(time.dur)}</span>
        </div>
        <div className="bar" onClick={seek} role="presentation">
          <i style={{ width: `${time.dur ? Math.min(100, (time.cur / time.dur) * 100) : 0}%` }} />
        </div>
      </div>

      <small className="cine-copy">© 2026 Trailr · Trailers via YouTube</small>
    </div>
  );
}
