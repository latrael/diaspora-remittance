"use client";

import { useEffect, useState, useCallback } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt, usePublicClient } from "wagmi";
import { formatUnits } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { ESCROW_ADDRESS, ESCROW_ABI, MOCK_USDC_ADDRESS, MOCK_USDC_ABI } from "@/lib/contracts";

interface RemittanceData {
  id: number;
  sender: string;
  liquidityProvider: string;
  amount: bigint;
  fee: bigint;
  recipientPhone: string;
  recipientCountry: string;
  mobileMoneyProvider: string;
  completed: boolean;
  cancelled: boolean;
  createdAt: bigint;
}

export default function ProviderPage() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const [remittances, setRemittances] = useState<RemittanceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState<number | null>(null);

  // Check if connected wallet is approved provider
  const { data: isApproved } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "approvedProviders",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // USDC balance of LP
  const { data: usdcBalance } = useReadContract({
    address: MOCK_USDC_ADDRESS,
    abi: MOCK_USDC_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get remittance counter
  const { data: counter } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "remittanceCounter",
  });

  // Complete remittance
  const {
    writeContract: completeWrite,
    data: completeHash,
    isPending: isCompleting,
  } = useWriteContract();

  const { isSuccess: completeConfirmed } = useWaitForTransactionReceipt({ hash: completeHash });

  // Load all remittances assigned to this LP
  const loadRemittances = useCallback(async () => {
    if (!publicClient || !address || counter === undefined) return;
    setLoading(true);

    const count = Number(counter);
    const results: RemittanceData[] = [];

    for (let i = 0; i < count; i++) {
      try {
        const data = await publicClient.readContract({
          address: ESCROW_ADDRESS,
          abi: ESCROW_ABI,
          functionName: "getRemittance",
          args: [BigInt(i)],
        });

        const rem = data as {
          sender: string;
          liquidityProvider: string;
          amount: bigint;
          fee: bigint;
          recipientPhone: string;
          recipientCountry: string;
          mobileMoneyProvider: string;
          completed: boolean;
          cancelled: boolean;
          createdAt: bigint;
        };

        // Show all non-empty remittances; Complete button is gated per-remittance below
        if (rem.sender !== "0x0000000000000000000000000000000000000000") {
          results.push({
            id: i,
            sender: rem.sender,
            liquidityProvider: rem.liquidityProvider,
            amount: rem.amount,
            fee: rem.fee,
            recipientPhone: rem.recipientPhone,
            recipientCountry: rem.recipientCountry,
            mobileMoneyProvider: rem.mobileMoneyProvider,
            completed: rem.completed,
            cancelled: rem.cancelled,
            createdAt: rem.createdAt,
          });
        }
      } catch {
        // Skip invalid entries
      }
    }

    setRemittances(results);
    setLoading(false);
  }, [publicClient, address, counter]);

  useEffect(() => {
    loadRemittances();
  }, [loadRemittances]);

  // Reload after completing
  useEffect(() => {
    if (completeConfirmed) {
      setCompletingId(null);
      loadRemittances();
    }
  }, [completeConfirmed, loadRemittances]);

  function handleComplete(id: number) {
    if (completingId !== null) return; // Prevent double-click
    setCompletingId(id);
    completeWrite({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "completeRemittance",
      args: [BigInt(id)],
    });
  }

  const COUNTRY_META: Record<string, { flag: string; currency: string }> = {
    MA: { flag: "🇲🇦", currency: "MAD" },
    TN: { flag: "🇹🇳", currency: "TND" },
    DZ: { flag: "🇩🇿", currency: "DZD" },
    EG: { flag: "🇪🇬", currency: "EGP" },
    SN: { flag: "🇸🇳", currency: "XOF" },
  };

  if (!isConnected) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
        <div className="text-5xl">⚡</div>
        <h1 className="text-3xl font-bold">LP Dashboard</h1>
        <p className="text-gray-400">Connect the wallet that&apos;s registered as a provider</p>
        <ConnectButton />
      </div>
    );
  }

  const pending   = remittances.filter((r) => !r.completed && !r.cancelled);
  const completed = remittances.filter((r) => r.completed);
  const totalEarned = completed.reduce((sum, r) => sum + r.amount, 0n);
  const isMyWallet = (lp: string) => lp.toLowerCase() === address?.toLowerCase();

  /* ── tiny time-ago helper ── */
  function timeAgo(ts: bigint) {
    const diff = Math.floor(Date.now() / 1000) - Number(ts);
    if (diff < 60)  return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  }

  return (
    <div className="py-6">

      {/* ── top bar ─────────────────────────────────────────────────── */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Provider Console</h1>
          <p className="mt-0.5 font-mono text-xs text-gray-600">
            {address?.slice(0, 6)}…{address?.slice(-4)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isApproved ? (
            <span className="flex items-center gap-1.5 rounded-full border border-green-500/25 bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              Active Provider
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full border border-yellow-500/25 bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-400">
              <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
              Not Approved
            </span>
          )}
        </div>
      </div>

      {/* ── KPI strip ───────────────────────────────────────────────── */}
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          {
            label: "USDC Balance",
            value: usdcBalance !== undefined ? `$${parseFloat(formatUnits(usdcBalance, 6)).toFixed(2)}` : "—",
            color: "text-white",
          },
          {
            label: "Pending",
            value: String(pending.length),
            color: pending.length > 0 ? "text-amber-400" : "text-white",
          },
          {
            label: "Completed",
            value: String(completed.length),
            color: "text-green-400",
          },
          {
            label: "Total Settled",
            value: `$${parseFloat(formatUnits(totalEarned, 6)).toFixed(2)}`,
            color: "text-[#4D9AFF]",
          },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-white/8 bg-white/2 px-5 py-4"
          >
            <p className="text-xs text-gray-500">{k.label}</p>
            <p className={`mt-1 text-2xl font-extrabold tracking-tight ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* ── pending queue ────────────────────────────────────────────── */}
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-500">
          Queue · {pending.length} pending
        </h2>
        <button
          onClick={loadRemittances}
          className="rounded-lg border border-white/10 px-3 py-1 text-xs text-gray-400 transition hover:bg-white/5"
        >
          ↻ Refresh
        </button>
      </div>

      {loading ? (
        <div className="mb-8 flex items-center justify-center gap-2 rounded-xl border border-white/8 py-16 text-sm text-gray-600">
          <span className="animate-spin">⏳</span> Fetching from chain…
        </div>
      ) : pending.length === 0 ? (
        <div className="mb-8 rounded-xl border border-dashed border-white/10 py-16 text-center text-sm text-gray-600">
          No pending orders — share the app with senders to generate volume.
        </div>
      ) : (
        <div className="mb-8 overflow-hidden rounded-xl border border-white/8">
          {/* table header */}
          <div className="grid grid-cols-[2rem_1fr_7rem_9rem_8rem_7rem] gap-3 border-b border-white/8 bg-white/2 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-600">
            <span>#</span>
            <span>Recipient</span>
            <span>Amount</span>
            <span>Provider</span>
            <span>Age</span>
            <span />
          </div>
          {pending.map((r, idx) => {
            const mine = isMyWallet(r.liquidityProvider);
            const meta = COUNTRY_META[r.recipientCountry];
            return (
              <div
                key={r.id}
                className={`grid grid-cols-[2rem_1fr_7rem_9rem_8rem_7rem] items-center gap-3 px-4 py-3.5 text-sm transition ${
                  idx !== pending.length - 1 ? "border-b border-white/6" : ""
                } ${mine ? "hover:bg-white/2" : "opacity-40"}`}
              >
                {/* id */}
                <span className="font-mono text-xs text-gray-600">{r.id}</span>

                {/* recipient */}
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">
                    {meta?.flag ?? "🌍"} {r.recipientPhone}
                  </p>
                  <p className="text-xs text-gray-600 font-mono">
                    {r.sender.slice(0, 6)}…{r.sender.slice(-4)}
                  </p>
                </div>

                {/* amount */}
                <div>
                  <p className="font-semibold text-white">${formatUnits(r.amount, 6)}</p>
                  <p className="text-[10px] text-gray-600">+${formatUnits(r.fee, 6)} fee</p>
                </div>

                {/* provider */}
                <span className="truncate text-gray-300">{r.mobileMoneyProvider}</span>

                {/* age */}
                <span className="text-xs text-gray-600">{timeAgo(r.createdAt)}</span>

                {/* action */}
                <button
                  onClick={() => handleComplete(r.id)}
                  disabled={!mine || isCompleting}
                  title={!mine ? "Assigned to a different provider" : undefined}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    mine
                      ? "bg-green-600 text-white hover:bg-green-500 disabled:opacity-50"
                      : "cursor-default bg-white/5 text-gray-600"
                  }`}
                >
                  {!mine
                    ? "—"
                    : completingId === r.id && isCompleting
                      ? "…"
                      : "Confirm"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ── completed history ────────────────────────────────────────── */}
      {completed.length > 0 && (
        <>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-gray-500">
            History · {completed.length} settled
          </h2>
          <div className="overflow-hidden rounded-xl border border-white/8">
            {completed.map((r, idx) => {
              const meta = COUNTRY_META[r.recipientCountry];
              return (
                <div
                  key={r.id}
                  className={`flex items-center justify-between gap-4 px-4 py-3 text-sm ${
                    idx !== completed.length - 1 ? "border-b border-white/6" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 rounded-full bg-green-500/10 p-1.5 text-green-400 text-xs">✓</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-white">
                        {meta?.flag ?? "🌍"} {r.recipientPhone} · {r.mobileMoneyProvider}
                      </p>
                      <p className="text-xs text-gray-600">{timeAgo(r.createdAt)}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-semibold text-green-400">
                    +${formatUnits(r.amount, 6)}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
