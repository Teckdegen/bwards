"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatUnits } from "viem";
import { ink } from "viem/chains";
import { useAccount, useDisconnect, useReadContracts, useSignMessage } from "wagmi";

import { formatCardPhrase } from "@/lib/cryptorefills/fx";
import { computeReward } from "@/lib/perks/engine";
import type { PriceMap } from "@/lib/perks/prices";
import { REGIONS, STOCK_DECIMALS, STOCKS, type StockDef } from "@/lib/perks/stocks";
import { IWARDS_TIERS, nextTier, nextUnlock, resolveTier } from "@/lib/perks/tiers";
import { CLAIMS_CLOSED, IWARDS_TOKEN } from "@/lib/perks/token";
import type { ClaimRow } from "@/lib/store/claims";
import { openConnect } from "@/lib/wallet/config";
import { claimMessage } from "@/lib/wallet/proof";

const erc20Abi = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
] as const;

/** The token contract, or null until $IWARDS launches (claims stay closed until then). */
const TOKEN = IWARDS_TOKEN.address;
const TOKEN_URL = TOKEN ? `https://explorer.inkonchain.com/token/${TOKEN}` : null;

type Treasury = {
  configured: boolean;
  address: string | null;
  usdc: number;
  available: number;
  gasOk: boolean;
  payoutsOpen: boolean;
};

type ClaimResponse =
  | { ok: true; cardUsd: number; cardCurrency: string; cardPhrase: string; brandName: string; message: string }
  | { ok: false; code: string; message: string };

function shortAddr(a?: string) {
  if (!a) return "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function money(n: number) {
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  return n.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** "$8 AAPLx" / "$150 $IWARDS + $8 AAPLx" */
function needText(u: { needIwards: number; needStock: number }, ticker: string) {
  const up = (n: number) => money(Math.ceil(n));
  const parts: string[] = [];
  if (u.needIwards > 0) parts.push(`${up(u.needIwards)} $IWARDS`);
  if (u.needStock > 0) parts.push(`${up(u.needStock)} ${ticker}`);
  return parts.join(" + ");
}

function when(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}


const ic = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;
function IconUser() {
  return <svg {...ic}><circle cx="12" cy="8" r="4.2" /><path d="M3.5 21c.8-4.4 4.2-7 8.5-7s7.7 2.6 8.5 7z" /></svg>;
}
function IconHome() {
  return <svg {...ic}><path d="M12 3 2.5 11h2.7v9.5h5.3v-6h3v6h5.3V11h2.7z" /></svg>;
}
function IconBars() {
  return <svg {...ic}><rect x="3" y="11" width="5" height="9.5" rx="1.6" /><rect x="9.5" y="6.5" width="5" height="14" rx="1.6" /><rect x="16" y="3.5" width="5" height="17" rx="1.6" /></svg>;
}
function IconReceiptSm() {
  return <svg {...ic}><path d="M6 2.5h12a1.5 1.5 0 0 1 1.5 1.5v17.5l-2.5-1.8-2.5 1.8-2.5-1.8-2.5 1.8-2.5-1.8-2.5 1.8V4A1.5 1.5 0 0 1 6 2.5zM8 7v1.8h8V7zm0 4v1.8h8V11zm0 4v1.8h5V15z" /></svg>;
}
function IconWallet() {
  return <svg {...ic} width={26} height={26}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H18v3.5h1.5A1.5 1.5 0 0 1 21 8v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A2.5 2.5 0 0 1 4 18.5zM6.5 5a.75.75 0 0 0 0 1.5H16V5zM16 12a1.75 1.75 0 1 0 0 3.5A1.75 1.75 0 0 0 16 12z" /></svg>;
}
function IconGift() {
  return <svg {...ic} width={26} height={26}><path d="M20 7h-2.2A3 3 0 0 0 12 3.8 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h7.2V7h1.6v5H20a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1zM9.2 7A1.2 1.2 0 1 1 11 5.9V7zm3.8 0V5.9A1.2 1.2 0 1 1 14.8 7zM4 13.5V20a1.5 1.5 0 0 0 1.5 1.5h5.7v-8zm8.8 8h5.7A1.5 1.5 0 0 0 20 20v-6.5h-7.2z" /></svg>;
}
function IconReceipt() {
  return (
    <svg width="84" height="96" viewBox="0 0 84 96" fill="none" stroke="#B4BAC6" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d="M12 6h60a6 6 0 0 1 6 6v76l-11-8-12 8-12-8-12 8-12-8-11 8V12a6 6 0 0 1 6-6z" />
      <path d="M26 34h32M26 50h32" />
    </svg>
  );
}

export function AppShell() {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const [stage, setStage] = useState<"idle" | "sign" | "send">("idle");
  const [claimErr, setClaimErr] = useState("");

  const [selected, setSelected] = useState<StockDef | null>(null);
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState("US");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<"success" | "deferred" | "claimed" | "limit" | null>(null);
  const [outcomeMsg, setOutcomeMsg] = useState("");
  const [paidPhrase, setPaidPhrase] = useState("");
  const [paidBrand, setPaidBrand] = useState("");
  const [claimRows, setClaims] = useState<ClaimRow[]>([]);
  const [tab, setTab] = useState<"rewards" | "clubs">("rewards");
  const [profileOpen, setProfileOpen] = useState(false);
  const [prices, setPrices] = useState<PriceMap | null>(null);
  const [iwardsUsdLive, setIwardsUsdLive] = useState(0);

  const live = isConnected && !!address;
  const wallet = address;
  const signedIn = isConnected;
  const iwardsUsdEach = iwardsUsdLive;
  const [treasury, setTreasury] = useState<Treasury | null>(null);

  useEffect(() => {
    let alive = true;
    function refreshPrices() {
      fetch("/api/prices")
        .then((r) => r.json())
        .then((p: { stocks: PriceMap; iwards: number }) => {
          if (!alive) return;
          setPrices(p.stocks);
          if (p.iwards > 0) setIwardsUsdLive(p.iwards);
        })
        .catch(() => {});
    }
    function refreshTreasury() {
      fetch("/api/treasury")
        .then((r) => r.json())
        .then((t: Treasury) => alive && setTreasury(t))
        .catch(() => {});
    }
    refreshPrices();
    refreshTreasury();
    const t = setInterval(() => {
      refreshPrices();
      refreshTreasury();
    }, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const balancesQuery = useReadContracts({
    contracts: address
      ? [
          ...STOCKS.map((s) => ({
            address: s.address,
            abi: erc20Abi,
            functionName: "balanceOf" as const,
            args: [address] as const,
            chainId: ink.id,
          })),
          ...(TOKEN
            ? [{ address: TOKEN, abi: erc20Abi, functionName: "balanceOf" as const, args: [address] as const, chainId: ink.id }]
            : []),
        ]
      : [],
    query: { enabled: live, refetchInterval: 30_000 },
  });

  const iwardsTokens = useMemo(() => {
    const r = balancesQuery.data?.[STOCKS.length];
    if (r?.status === "success" && typeof r.result === "bigint") {
      return Number(formatUnits(r.result, IWARDS_TOKEN.decimals));
    }
    return 0;
  }, [balancesQuery.data]);

  const iwardsUsd = iwardsTokens * iwardsUsdEach;
  const tier = resolveTier(iwardsUsd);
  const upNext = nextTier(iwardsUsd);

  const holdings = useMemo(() => {
    return STOCKS.map((stock, i) => {
      let tokens = 0;
      const usdEach = prices?.[stock.id] ?? stock.usdPerToken;
      const result = balancesQuery.data?.[i];
      if (result?.status === "success" && typeof result.result === "bigint") {
        tokens = Number(formatUnits(result.result, STOCK_DECIMALS));
      }
      const reward = computeReward({
        stockTokens: tokens,
        stockUsdPerToken: usdEach,
        iwardsTokens,
        iwardsUsdPerToken: iwardsUsdEach,
      });
      return {
        stock,
        amount: reward.tokens,
        usd: reward.stockUsd,
        cardUsd: reward.cardUsd,
        tier: reward.tier,
        eligible: reward.eligible,
        reason: reward.reason,
        unlock: nextUnlock(reward.iwardsUsd, reward.stockUsd),
      };
    }).sort((a, b) => b.usd - a.usd);
  }, [balancesQuery.data, prices, iwardsTokens, iwardsUsdEach]);

  const claims = wallet ? claimRows : [];
  const totalUsd = holdings.reduce((sum, h) => sum + h.usd, 0);
  const heldCount = holdings.filter((h) => h.amount > 0).length;
  const eligibleCount = holdings.filter((h) => h.eligible).length;
  const selectedHold = holdings.find((h) => h.stock.id === selected?.id) ?? null;

  async function refreshClaims(addr: string) {
    try {
      const res = await fetch(`/api/claims?wallet=${addr}`);
      setClaims(res.ok ? ((await res.json()) as ClaimRow[]) : []);
    } catch {
      setClaims([]);
    }
  }

  useEffect(() => {
    if (!wallet) return;
    let alive = true;
    fetch(`/api/claims?wallet=${wallet}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: ClaimRow[]) => alive && setClaims(rows))
      .catch(() => alive && setClaims([]));
    return () => {
      alive = false;
    };
  }, [wallet]);

  function openClaim(stock: StockDef) {
    setOutcome(null);
    setOutcomeMsg("");
    setPaidPhrase("");
    setClaimErr("");
    setEmail("");
    setSelected(stock);
  }

  function closeClaim() {
    setSelected(null);
    setOutcome(null);
    setOutcomeMsg("");
    setPaidPhrase("");
    setEmail("");
  }

  async function onClaim() {
    if (!selected || !selectedHold?.eligible || !email || !wallet) return;
    setBusy(true);
    setOutcome(null);
    setClaimErr("");
    try {
      // 1) One-time nonce, 2) wallet signs the claim (free, no transaction), 3) server verifies + pays.
      setStage("sign");
      const n = await fetch("/api/claim/nonce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet }),
      });
      if (!n.ok) throw new Error(((await n.json().catch(() => ({}))) as { error?: string }).error || "Claims are not open yet.");
      const { nonce, issuedAt } = (await n.json()) as { nonce: string; issuedAt: string };
      const cleanEmail = email.trim();
      let signature: string;
      try {
        signature = await signMessageAsync({
          message: claimMessage({ wallet, stockId: selected.id, email: cleanEmail, region, nonce, issuedAt }),
        });
      } catch {
        setClaimErr("Signature cancelled. You need to sign to prove this wallet is yours.");
        return;
      }

      setStage("send");
      const r = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet, email: cleanEmail, stockId: selected.id, region, nonce, issuedAt, signature }),
      });
      const res = (await r.json()) as ClaimResponse;
      await refreshClaims(wallet);

      if (!res.ok) {
        if (["BAD_NONCE", "BAD_SIGNATURE", "NO_SIGNATURE", "BAD_INPUT"].includes(res.code)) {
          setClaimErr(res.message);
          return;
        }
        setOutcomeMsg(res.message);
        if (res.code === "ALREADY_CLAIMED") setOutcome("claimed");
        else if (res.code === "MONTHLY_LIMIT") setOutcome("limit");
        else setOutcome("deferred");
        return;
      }
      setPaidPhrase(res.cardPhrase || formatCardPhrase(res.cardUsd || selectedHold.cardUsd, res.cardCurrency || "USD"));
      setPaidBrand(res.brandName);
      setOutcome("success");
    } catch (e) {
      setClaimErr(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
      setStage("idle");
    }
  }

  const thisMonth = new Date().toISOString().slice(0, 7);
  const todays = claims.filter((c) => c.created_at.slice(0, 7) === thisMonth);
  const earnedToday = todays.reduce((s, c) => s + Number(c.reward_usd ?? c.card_usd), 0);
  const earnedAll = claims.reduce((s, c) => s + Number(c.reward_usd ?? c.card_usd), 0);
  const dayLimit = tier?.claimsPerMonth ?? 0;
  const claimedIds = new Set(todays.map((c) => c.stock_id));
  const nextClaim = holdings.find((h) => h.eligible && !claimedIds.has(h.stock.id)) ?? null;
  const left = Math.max(0, dayLimit - todays.length);

  /** Cheapest way to a card when nothing is claimable yet (prefers clubs you already hold). */
  const bestUnlock =
    [...holdings]
      .filter((h) => !h.eligible && h.unlock)
      .sort((a, b) => Number(b.amount > 0) - Number(a.amount > 0) || a.unlock!.total - b.unlock!.total)[0] ?? null;

  function go(to: "home" | "clubs" | "history") {
    setTab(to === "clubs" ? "clubs" : "rewards");
    const el = to === "home" ? null : document.getElementById(to === "clubs" ? "bw-tabs" : "bw-history");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Payouts need the payout wallet funded (USDC + gas) and Cryptorefills set up. */
  const paused = signedIn && treasury !== null && !treasury.payoutsOpen;
  /** Only holders with a card waiting this month ever hear about the payout wallet. */
  const canClaimNow = signedIn && !!nextClaim && left > 0;

  function onPrimary() {
    if (!signedIn) return openConnect();
    if (!TOKEN) return go("clubs");
    if (canClaimNow) return paused ? go("clubs") : openClaim(nextClaim!.stock);
    if (!nextClaim && bestUnlock) return openClaim(bestUnlock.stock);
    go("clubs");
  }

  const primaryLabel = !signedIn
    ? "Connect wallet"
    : !TOKEN
    ? "Claims open at launch"
    : canClaimNow
      ? paused
        ? "Payouts paused · treasury refilling"
        : `Claim ${money(nextClaim!.cardUsd)} ${nextClaim!.stock.brandName} card`
      : !nextClaim
        ? "Not eligible yet"
        : "All cards claimed this month";

  return (
    <div className="stake-page bw">
      <div className="bw-sky" aria-hidden="true" />

      <header className="bw-top">
        <Link href="/" className="bw-logo" aria-label="iwards home">
          <img src="/logo-mark.svg" alt="" />
          <span>wards</span>
        </Link>
      </header>

      <main className="bw-main">
        <section className="bw-balance">
          <p className="bw-label">{signedIn ? "Your stake" : "Gift cards earned"}</p>
          <h1 className="bw-total">{money(signedIn ? totalUsd : 0)}</h1>
          <p className="bw-sub">
            {!signedIn
              ? "Hold $IWARDS + xStocks on Ink to start."
              : `${heldCount} ${heldCount === 1 ? "club" : "clubs"} · ${money(iwardsUsd)} $IWARDS`}
          </p>
        </section>

        <button type="button" className="bw-cta" onClick={onPrimary}>
          {signedIn ? <IconGift /> : <IconWallet />}
          <span>{primaryLabel}</span>
        </button>
        {!signedIn ? (
          <div className="bw-cta-alt">
            {TOKEN_URL ? <a href={TOKEN_URL} target="_blank" rel="noopener noreferrer">View $IWARDS ↗</a> : <span>$IWARDS is coming soon</span>}
          </div>
        ) : null}

        <nav className="bw-tabs" id="bw-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "rewards"} className={tab === "rewards" ? "on" : ""} onClick={() => setTab("rewards")}>
            This month
          </button>
          <button type="button" role="tab" aria-selected={tab === "clubs"} className={tab === "clubs" ? "on" : ""} onClick={() => setTab("clubs")}>
            Your clubs
          </button>
        </nav>

        {tab === "rewards" ? (
          <section className="bw-card bw-stats">
            <div className="bw-stat-grid">
              <div>
                <small>Earned this month</small>
                <strong>{money(earnedToday)}</strong>
              </div>
              <div>
                <small>Cards all time</small>
                <strong>{signedIn ? claims.length : 0}</strong>
              </div>
            </div>
            <div className="bw-limit">
              <img src="/logo-mark.svg" alt="" />
              <div>
                <strong>Monthly cards</strong>
                <small>
                  {!signedIn
                    ? "Connect to see your tier"
                    : tier && !holdings.some((h) => h.eligible)
                      ? `${tier.name} tier · no club at $100+ yet`
                      : tier
                      ? `${left} ${left === 1 ? "card" : "cards"} left this month · ${tier.name} tier`
                      : "Hold $250+ of $IWARDS to unlock"}
                </small>
              </div>
              <b>
                {todays.length} / {dayLimit}
              </b>
            </div>
            <div className="bw-bar">
              <i style={{ width: `${dayLimit ? Math.max(3, (todays.length / dayLimit) * 100) : 3}%` }} />
            </div>
            {signedIn ? (
              <p className="bw-hint">
                {tier ? `Up to ${money(tier.card)} cards (needs ${money(tier.stockMinUsd)}+ in the club). ` : ""}
                {upNext
                  ? `Hold ${money(upNext.iwardsHoldUsd - iwardsUsd)} more $IWARDS for ${upNext.name} (${money(upNext.card)}).`
                  : "You're on the top tier."}
                {earnedAll > 0 ? ` ${money(earnedAll)} earned all time.` : ""}
              </p>
            ) : null}
            {canClaimNow ? (
            <div className={`bw-treasury ${treasury?.payoutsOpen ? "ok" : "low"}`}>
              <i />
              <span>
                {!treasury
                  ? "Checking payout wallet…"
                  : !treasury.configured
                    ? "Payout wallet not set up yet"
                    : treasury.payoutsOpen
                      ? `Payout wallet: ${money(treasury.available)} USDC ready`
                      : `Payout wallet refilling (${money(treasury.available)} USDC${treasury.gasOk ? "" : ", needs gas"})`}
              </span>
              {treasury?.address ? (
                <a href={`https://basescan.org/address/${treasury.address}`} target="_blank" rel="noopener noreferrer">
                  View ↗
                </a>
              ) : null}
            </div>
            ) : null}
          </section>
        ) : (
          <section className="bw-card bw-clubs">
            {holdings.map((h) => (
              <button key={h.stock.id} type="button" className="bw-row" onClick={() => openClaim(h.stock)}>
                <img className="bw-row-logo" src={h.stock.image} alt="" />
                <span className="bw-row-mid">
                  <strong>{h.stock.name}</strong>
                  <small>
                    {h.stock.id}
                    {signedIn && h.eligible ? (
                      <em> · {claimedIds.has(h.stock.id) ? "claimed this month" : `${money(h.cardUsd)} ${h.stock.brandName}`}</em>
                    ) : signedIn && h.amount > 0 && h.unlock ? (
                      <em className="bw-need"> · add {needText(h.unlock, h.stock.id)}</em>
                    ) : null}
                  </small>
                </span>
                <span className="bw-row-right">
                  <strong>{money(h.usd)}</strong>
                  <small>{h.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</small>
                </span>
              </button>
            ))}
          </section>
        )}

        <section className="bw-history" id="bw-history">
          <h2>Recent claims</h2>
          {claims.length === 0 ? (
            <div className="bw-empty">
              <IconReceipt />
              <strong>No claims yet</strong>
              <p>Hold $100+ of a club and $IWARDS to claim your first card.</p>
            </div>
          ) : (
            <div className="bw-card">
              {claims.map((item) => (
                <div key={item.id} className="bw-row bw-row--static">
                  <img className="bw-row-logo" src={STOCKS.find((s) => s.id === item.stock_id)?.image ?? "/logo-mark.svg"} alt="" />
                  <span className="bw-row-mid">
                    <strong>{item.brand_name || item.stock_name} card</strong>
                    <small>
                      {item.stock_id} · {when(item.created_at)}
                    </small>
                  </span>
                  <span className="bw-row-right">
                    <strong>{formatCardPhrase(Number(item.card_usd), item.card_currency || "USD")}</strong>
                    <small className="bw-paid">Sent</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <nav className="bw-dock" aria-label="App">
        <button type="button" className={tab === "rewards" ? "on" : ""} onClick={() => go("home")}>
          <IconHome />
          <span>Home</span>
        </button>
        <button type="button" className={tab === "clubs" ? "on" : ""} onClick={() => go("clubs")}>
          <IconBars />
          <span>Clubs</span>
        </button>
        <button type="button" onClick={() => go("history")}>
          <IconReceiptSm />
          <span>Claims</span>
        </button>
        <button type="button" onClick={() => (signedIn ? setProfileOpen(true) : openConnect())}>
          <IconUser />
          <span>Profile</span>
        </button>
      </nav>

      {profileOpen ? (
        <div className="stake-sheet" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setProfileOpen(false)}>
          <div className="stake-sheet-panel">
            <button type="button" className="stake-sheet-close" onClick={() => setProfileOpen(false)}>
              Close
            </button>
            <div className="stake-sheet-brand">
              <img src="/logo.svg" alt="" />
              <div>
                <h3>{shortAddr(address)}</h3>
                <p>
                  {tier ? `${tier.name} tier` : "No tier yet"} · {money(iwardsUsd)} $IWARDS
                </p>
              </div>
            </div>
            {TOKEN_URL ? (
              <a className="stake-btn stake-btn--block stake-btn--ghost bw-sheet-link" href={TOKEN_URL} target="_blank" rel="noopener noreferrer">
                View $IWARDS on Ink ↗
              </a>
            ) : null}
            <button
              type="button"
              className="stake-btn stake-btn--block"
              onClick={() => {
                setProfileOpen(false);
                disconnect();
              }}
            >
              Disconnect
            </button>
          </div>
        </div>
      ) : null}

      {selected && selectedHold ? (
        <div className="stake-sheet" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && closeClaim()}>
          <div className="stake-sheet-panel">
            <button type="button" className="stake-sheet-close" onClick={closeClaim}>
              Close
            </button>

            {outcome === "success" ? (
              <div className="stake-sent">
                <img src={selected.image} alt="" />
                <h3>Successful</h3>
                <p className="stake-sent-amount">{paidPhrase}</p>
                <p>
                  Your {paidBrand} gift card ({paidPhrase}) was sent to {email}.
                </p>
                <button type="button" className="stake-btn stake-btn--block" onClick={closeClaim}>
                  Done
                </button>
              </div>
            ) : outcome === "claimed" ? (
              <div className="stake-sent">
                <img src={selected.image} alt="" />
                <h3>Already claimed</h3>
                <p>You already claimed your {selected.name} club card this month.</p>
                <button type="button" className="stake-btn stake-btn--block" onClick={closeClaim}>
                  Done
                </button>
              </div>
            ) : outcome === "limit" ? (
              <div className="stake-sent">
                <img src={selected.image} alt="" />
                <h3>Monthly limit</h3>
                <p>{outcomeMsg || "You've used this month's cards for your tier. New cards open on the 1st."}</p>
                <button type="button" className="stake-btn stake-btn--block" onClick={closeClaim}>
                  Done
                </button>
              </div>
            ) : outcome === "deferred" ? (
              <div className="stake-sent">
                <img src={selected.image} alt="" />
                <h3>You&apos;re eligible</h3>
                <p>{outcomeMsg || "You're eligible for a payout, but we can't process that now. Try again later."}</p>
                <button type="button" className="stake-btn stake-btn--block" onClick={() => setOutcome(null)}>
                  Try again
                </button>
              </div>
            ) : (
              <>
                <div className="stake-sheet-brand">
                  <img src={selected.image} alt="" />
                  <div>
                    <h3>{selected.name} club</h3>
                    <p>
                      {selectedHold.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {selected.id} ·{" "}
                      {money(selectedHold.usd)}
                    </p>
                  </div>
                </div>

                {!selectedHold.eligible ? (
                  <p className="stake-banner">
                    {!TOKEN ? `${CLAIMS_CLOSED} ` : ""}
                    {selectedHold.unlock
                      ? `Add ${needText(selectedHold.unlock, selected.id)} to unlock ${money(selectedHold.unlock.tier.card)} ${selected.brandName} cards every month (${selectedHold.unlock.tier.name}).`
                      : `Hold at least $250 of $IWARDS and $100 of ${selected.id} to unlock Access ($5 a month).`}
                  </p>
                ) : (
                  <>
                    {paused ? (
                      <p className="stake-banner">
                        You&apos;re eligible! Payouts are paused while the payout wallet refills. Your card stays
                        claimable this month.
                      </p>
                    ) : null}
                    <div className="stake-reward">
                      <small>This month&apos;s card</small>
                      <strong>
                        {money(selectedHold.cardUsd)} {selected.brandName}
                      </strong>
                      <span>{selectedHold.tier?.name} tier · paid by Cryptorefills</span>
                    </div>

                    <label className="stake-field">
                      <span>Region</span>
                      <select value={region} onChange={(e) => setRegion(e.target.value)}>
                        {REGIONS.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.flag} {r.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="stake-field">
                      <span>Email</span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@email.com"
                      />
                    </label>

                    <button
                      type="button"
                      className="stake-btn stake-btn--block"
                      disabled={busy || !email || paused}
                      onClick={onClaim}
                    >
                      {stage === "sign" ? "Confirm in your wallet…" : stage === "send" ? "Sending your card…" : "Sign & claim gift card"}
                    </button>
                    {claimErr ? <p className="bw-err">{claimErr}</p> : null}
                    <p className="bw-sign-note">
                      Your wallet will ask you to sign a message. It&apos;s free and only proves this wallet is yours.
                    </p>
                  </>
                )}

                <div className="bw-ladder">
                  <p>Monthly card for this club</p>
                  {IWARDS_TIERS.map((t) => (
                    <div key={t.id} className={selectedHold.tier?.id === t.id ? "on" : ""}>
                      <strong>{t.name}</strong>
                      <span>
                        {money(t.iwardsHoldUsd)} $IWARDS + {money(t.stockMinUsd)} {selected.id}
                      </span>
                      <b>
                        {money(t.card)}
                        {t.claimsPerMonth > 1 ? ` ×${t.claimsPerMonth}` : ""}
                      </b>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
