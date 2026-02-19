import Link from "next/link";

const CORRIDORS = [
  { from: "🇺🇸", fromName: "USA",     fromCurrency: "USD", to: "🇩🇿", toName: "Algeria",  rate: "DA 134",   highlight: false },
  { from: "🇫🇷", fromName: "France",  fromCurrency: "EUR", to: "🇩🇿", toName: "Algeria",  rate: "DA 145",   highlight: true  },
  { from: "🇩🇪", fromName: "Germany", fromCurrency: "EUR", to: "🇲🇦", toName: "Morocco",  rate: "MAD 10.8", highlight: false },
  { from: "🇬🇧", fromName: "UK",      fromCurrency: "GBP", to: "🇲🇦", toName: "Morocco",  rate: "MAD 12.8", highlight: false },
  { from: "🇨🇦", fromName: "Canada",  fromCurrency: "CAD", to: "🇹🇳", toName: "Tunisia",  rate: "DT 2.3",   highlight: false },
];

const STATS = [
  { value: "0.3%",    label: "Platform fee",        sub: "vs 6–9% on average" },
  { value: "< 5 min", label: "Settlement time",     sub: "vs 1–3 business days" },
  { value: "$0",      label: "FX markup",           sub: "mid-market rate always" },
  { value: "100%",    label: "Non-custodial",       sub: "funds held in escrow only" },
];

const STEPS = [
  {
    num: "01",
    title: "Deposit on-chain",
    desc: "Sender locks USDC into the escrow smart contract from any wallet. No bank account needed.",
    icon: "🔐",
  },
  {
    num: "02",
    title: "Local LP fulfills",
    desc: "A verified liquidity provider sends the equivalent cash via BaridiMob, CCP, Orange Money, or Wafacash.",
    icon: "📲",
  },
  {
    num: "03",
    title: "Escrow releases",
    desc: "LP confirms delivery on-chain. USDC transfers to LP automatically. Recipient gets cash in minutes.",
    icon: "⚡",
  },
];

export default function HomePage() {
  return (
    <div className="pb-16">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-20 text-center overflow-hidden">
        {/* Subtle radial glow behind headline */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 mx-auto h-full w-full"
          style={{
            background:
              "radial-gradient(ellipse 70% 40% at 50% 10%, rgba(0,82,255,0.12) 0%, transparent 70%)",
          }}
        />

        <div className="relative">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#0052FF]/25 bg-[#0052FF]/8 px-4 py-1.5 text-sm text-[#4D9AFF]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4D9AFF] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4D9AFF]" />
            </span>
            Live on Base Sepolia · EthDenver 2026
          </div>

          <h1 className="mx-auto max-w-4xl text-5xl font-extrabold leading-[1.1] tracking-tight md:text-7xl">
            Send money home.
            <br />
            <span className="gradient-text">No middlemen.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-400">
            The North African diaspora sends{" "}
            <strong className="text-white">$50 billion</strong> home every year — losing{" "}
            <strong className="text-white">$3–4 billion</strong> in fees and FX markups.
            Diaspora Remit settles in stablecoins and delivers to local mobile money in minutes.
          </p>

          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href="/send"
              className="rounded-xl bg-[#0052FF] px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#0052FF]/25 transition hover:bg-[#003ECB] hover:shadow-[#0052FF]/40"
            >
              Send Money Now →
            </Link>
            <Link
              href="/provider"
              className="rounded-xl border border-white/15 px-8 py-3.5 text-base font-semibold text-gray-300 transition hover:bg-white/5"
            >
              Become an LP
            </Link>
          </div>
        </div>
      </section>

      {/* ── Corridors ────────────────────────────────────────────────── */}
      <section className="mb-24">
        <p className="mb-5 text-center text-xs font-semibold uppercase tracking-widest text-gray-600">
          Active corridors
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CORRIDORS.map((c, i) => (
            <div
              key={i}
              className={`group relative overflow-hidden rounded-2xl border p-4 transition ${
                c.highlight
                  ? "border-[#0052FF]/40 bg-[#0052FF]/6"
                  : "border-white/8 bg-white/2 hover:border-white/15"
              }`}
            >
              {c.highlight && (
                <span className="absolute right-2.5 top-2.5 rounded-full bg-[#0052FF]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#4D9AFF]">
                  Demo
                </span>
              )}
              <div className="mb-2 flex items-center gap-1.5 text-2xl">
                <span>{c.from}</span>
                <span className="text-xs text-gray-600">→</span>
                <span>{c.to}</span>
              </div>
              <p className="text-xs font-medium text-white">
                {c.fromName} → {c.toName}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">1 {c.fromCurrency} ≈ {c.rate}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Stats row ────────────────────────────────────────────────── */}
      <section className="mb-24">
        <div className="rounded-2xl border border-white/8 bg-white/2 p-6">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-4xl font-extrabold tracking-tight gradient-text">{s.value}</p>
                <p className="mt-1 text-sm font-semibold text-white">{s.label}</p>
                <p className="mt-0.5 text-xs text-gray-500">{s.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="mb-24">
        <h2 className="mb-12 text-center text-3xl font-bold">How it works</h2>
        <div className="relative grid gap-6 md:grid-cols-3">
          {/* connector line (desktop only) */}
          <div
            aria-hidden
            className="absolute top-10 left-[calc(1/6*100%+1rem)] right-[calc(1/6*100%+1rem)] hidden h-px bg-gradient-to-r from-transparent via-[#0052FF]/30 to-transparent md:block"
          />
          {STEPS.map((s) => (
            <div
              key={s.num}
              className="card card-hover relative flex flex-col gap-4 p-7 transition"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{s.icon}</span>
                <span className="rounded-full bg-[#0052FF]/15 px-2.5 py-0.5 text-xs font-bold text-[#4D9AFF]">
                  {s.num}
                </span>
              </div>
              <div>
                <h3 className="mb-1.5 text-lg font-bold">{s.title}</h3>
                <p className="text-sm leading-relaxed text-gray-400">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Fee comparison callout ────────────────────────────────────── */}
      <section className="mb-24">
        <div className="overflow-hidden rounded-2xl border border-white/8">
          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/8">
            {[
              { service: "Western Union",  fee: "~7%",     time: "1–3 days", bad: true },
              { service: "Bank Transfer",  fee: "$25–45",  time: "2–5 days", bad: true },
              { service: "Diaspora Remit", fee: "0.3%",    time: "< 5 min",  bad: false },
            ].map((r) => (
              <div
                key={r.service}
                className={`flex flex-col gap-2 px-8 py-7 ${
                  !r.bad ? "bg-[#0052FF]/5" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-300">{r.service}</p>
                  {!r.bad && (
                    <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-green-400">
                      Best
                    </span>
                  )}
                </div>
                <p
                  className={`text-4xl font-extrabold ${
                    r.bad ? "text-red-400" : "text-green-400"
                  }`}
                >
                  {r.fee}
                </p>
                <p className="text-xs text-gray-500">⏱ {r.time}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-white/8 bg-white/2 px-8 py-4 text-center text-sm text-gray-500">
            Example: sending <strong className="text-white">$200</strong> to Algeria.{" "}
            Western Union charges ~$14. Diaspora Remit charges{" "}
            <strong className="text-green-400">$0.60</strong>.
          </div>
        </div>
      </section>

      {/* ── Tech + CTA ───────────────────────────────────────────────── */}
      <section className="text-center">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {["Base L2", "Solidity", "USDC", "Hardhat", "Next.js", "wagmi", "RainbowKit"].map(
            (t) => (
              <span
                key={t}
                className="rounded-full border border-white/10 bg-white/4 px-3.5 py-1 text-xs text-gray-400"
              >
                {t}
              </span>
            )
          )}
        </div>
        <Link
          href="/send"
          className="inline-block rounded-xl bg-[#0052FF] px-10 py-4 text-base font-semibold text-white shadow-lg shadow-[#0052FF]/25 transition hover:bg-[#003ECB]"
        >
          Try the demo →
        </Link>
      </section>
    </div>
  );
}
