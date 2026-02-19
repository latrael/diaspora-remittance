"use client";

import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { ESCROW_ADDRESS, ESCROW_ABI, MOCK_USDC_ADDRESS, MOCK_USDC_ABI } from "@/lib/contracts";
import { COUNTRIES, getProvidersForCountry, getCountry } from "@/lib/providers";

type Step = "form" | "approve" | "send" | "done";

export default function SendPage() {
  const { address, isConnected } = useAccount();

  // Form state
  const [amount, setAmount] = useState("100");
  const [recipientPhone, setRecipientPhone] = useState("+213 5");
  const [country, setCountry] = useState("DZ");
  const [provider, setProvider] = useState("baridimob");
  const [step, setStep] = useState<Step>("form");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [showSmsToast, setShowSmsToast] = useState(false);

  const availableProviders = getProvidersForCountry(country);
  const selectedCountry = getCountry(country);
  const amountBigInt = parseUnits(amount || "0", 6);

  // Fee calculation (0.30%)
  const feeBps = 30n;
  const fee = (amountBigInt * feeBps) / 10000n;
  const netAmount = amountBigInt - fee;

  // Read USDC balance
  const { data: usdcBalance } = useReadContract({
    address: MOCK_USDC_ADDRESS,
    abi: MOCK_USDC_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Read current allowance
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: MOCK_USDC_ADDRESS,
    abi: MOCK_USDC_ABI,
    functionName: "allowance",
    args: address ? [address, ESCROW_ADDRESS] : undefined,
    query: { enabled: !!address },
  });

  // Read contract owner to use as LP in demo (fallback if no dedicated LP)
  const { data: contractOwner } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: "owner",
  });

  // Approve USDC
  const {
    writeContract: approveWrite,
    data: approveHash,
    isPending: isApproving,
  } = useWriteContract();

  const { isSuccess: approveConfirmed } = useWaitForTransactionReceipt({ hash: approveHash });

  // Create remittance
  const {
    writeContract: createWrite,
    data: createHash,
    isPending: isCreating,
  } = useWriteContract();

  const { isSuccess: createConfirmed } = useWaitForTransactionReceipt({ hash: createHash });

  // When approval confirms, move to send step
  useEffect(() => {
    if (approveConfirmed) {
      refetchAllowance();
      setStep("send");
    }
  }, [approveConfirmed, refetchAllowance]);

  // When create confirms, show done + trigger mock SMS notification
  useEffect(() => {
    if (!createConfirmed || !createHash) return;
    setTxHash(createHash);
    setStep("done");
    const t1 = setTimeout(() => setShowSmsToast(true), 2000);
    const t2 = setTimeout(() => setShowSmsToast(false), 7000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [createConfirmed, createHash]);

  // Reset provider when country changes
  useEffect(() => {
    const providers = getProvidersForCountry(country);
    if (providers.length > 0 && !providers.find((p) => p.id === provider)) {
      setProvider(providers[0].id);
    }
  }, [country, provider]);

  const hasEnoughBalance = usdcBalance !== undefined && usdcBalance >= amountBigInt;
  const hasEnoughAllowance = allowance !== undefined && allowance >= amountBigInt;

  function handleApprove() {
    approveWrite({
      address: MOCK_USDC_ADDRESS,
      abi: MOCK_USDC_ABI,
      functionName: "approve",
      args: [ESCROW_ADDRESS, amountBigInt],
    });
    setStep("approve");
  }

  function handleSend() {
    const lpAddress = contractOwner as `0x${string}`;
    const providerName = availableProviders.find((p) => p.id === provider)?.name ?? provider;
    createWrite({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "createRemittance",
      args: [lpAddress, MOCK_USDC_ADDRESS, amountBigInt, recipientPhone, country, providerName],
    });
  }

  function handleSubmit() {
    if (!hasEnoughAllowance) {
      handleApprove();
    } else {
      setStep("send");
      handleSend();
    }
  }

  const localAmount =
    selectedCountry && amount ? (parseFloat(amount) * selectedCountry.exchangeRate).toFixed(2) : "0";

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center gap-6 py-24">
        <h1 className="text-3xl font-bold">Send Money</h1>
        <p className="text-gray-400">Connect your wallet to start sending money</p>
        <ConnectButton />
      </div>
    );
  }

  if (step === "done") {
    const providerName = availableProviders.find((p) => p.id === provider)?.name ?? provider;
    const timelineSteps = [
      {
        label: "Funds locked in escrow",
        sub: "Secured on Base Sepolia",
        status: "done" as const,
      },
      {
        label: "Liquidity provider assigned",
        sub: "Order routed to LP",
        status: "done" as const,
      },
      {
        label: "Mobile money transfer initiated",
        sub: `${providerName} payout processing`,
        status: "active" as const,
      },
      {
        label: "Recipient confirmation",
        sub: "< 5 minutes",
        status: "pending" as const,
      },
    ];

    return (
      <>
        {/* Mock SMS Toast */}
        {showSmsToast && (
          <div className="fixed bottom-6 right-6 z-50 max-w-xs rounded-xl border border-green-500/30 bg-[#0a180a] p-4 shadow-2xl shadow-black/60">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">📱</span>
              <p className="text-sm font-semibold text-green-400">Recipient Notified</p>
            </div>
            <p className="text-sm text-gray-300">{recipientPhone}</p>
            <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">
              &ldquo;Your transfer of {selectedCountry?.currencySymbol}{localAmount}{" "}
              {selectedCountry?.currency} via {providerName} is being processed. Expected in &lt;5 min.&rdquo;
            </p>
          </div>
        )}

        <div className="mx-auto max-w-lg py-16">
          <div className="card p-8">
            <div className="mb-4 text-center text-6xl">✅</div>
            <h2 className="mb-2 text-center text-2xl font-bold">Transfer Submitted!</h2>
            <p className="mb-6 text-center text-gray-400">
              Funds locked on-chain. The liquidity provider will push the mobile money payout shortly.
            </p>

            {/* Transaction Status Timeline */}
            <div className="mb-6 rounded-xl border border-white/10 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                Transfer Status
              </p>
              <div className="space-y-3">
                {timelineSteps.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        item.status === "done"
                          ? "bg-green-500/20 text-green-400"
                          : item.status === "active"
                            ? "bg-[#0052FF]/20 text-[#4D9AFF]"
                            : "bg-white/5 text-gray-600"
                      }`}
                    >
                      {item.status === "done" ? "✓" : item.status === "active" ? "↻" : "○"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          item.status === "done"
                            ? "text-white"
                            : item.status === "active"
                              ? "text-[#4D9AFF]"
                              : "text-gray-600"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-gray-600">{item.sub}</p>
                    </div>
                    <span
                      className={`shrink-0 text-xs ${
                        item.status === "done"
                          ? "text-green-400"
                          : item.status === "active"
                            ? "text-[#4D9AFF]"
                            : "text-gray-700"
                      }`}
                    >
                      {item.status === "done" ? "Done" : item.status === "active" ? "In progress" : "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="mb-6 space-y-2.5 rounded-xl bg-white/5 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Amount sent</span>
                <span className="font-medium">${amount} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Platform fee (0.30%)</span>
                <span className="font-medium text-gray-500">−${formatUnits(fee, 6)} USDC</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2">
                <span className="text-gray-400">Recipient receives</span>
                <span className="font-semibold text-green-400">
                  {selectedCountry?.currencySymbol} {localAmount} {selectedCountry?.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">To</span>
                <span className="font-medium">{recipientPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Via</span>
                <span className="font-medium">{providerName}</span>
              </div>
            </div>

            {txHash && (
              <div className="mb-4 text-center">
                <a
                  href={`https://sepolia.basescan.org/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[#4D9AFF] underline hover:text-[#7AB8FF]"
                >
                  View transaction on BaseScan ↗
                </a>
              </div>
            )}

            <button
              onClick={() => {
                setStep("form");
                setTxHash(undefined);
                setShowSmsToast(false);
              }}
              className="w-full rounded-xl border border-white/15 py-3 font-medium transition hover:bg-white/5"
            >
              Send Another
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-lg py-8">
      <h1 className="mb-2 text-3xl font-bold">Send Money</h1>
      <p className="mb-8 text-gray-400">
        US / Europe 🌍 → {selectedCountry?.flag} {selectedCountry?.name}
      </p>

      <div className="card p-6 space-y-6">
        {/* Amount */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-300">Amount (USDC)</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
              $
            </span>
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={step !== "form"}
              className="w-full rounded-lg border border-white/10 bg-white/5 py-3 pl-8 pr-16 text-lg font-medium outline-none transition focus:border-[#0052FF]/50 disabled:opacity-50"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
              USDC
            </span>
          </div>
          {usdcBalance !== undefined && (
            <p className="mt-1 text-xs text-gray-500">
              Balance: {formatUnits(usdcBalance, 6)} USDC
            </p>
          )}
        </div>

        {/* Recipient receives */}
        <div className="rounded-lg bg-white/5 p-4">
          <p className="text-xs text-gray-500">Recipient receives (approx.)</p>
          <p className="text-2xl font-bold">
            {selectedCountry?.currencySymbol} {localAmount}
          </p>
          <p className="text-xs text-gray-500">
            Rate: 1 USDC ≈ {selectedCountry?.exchangeRate} {selectedCountry?.currency}
          </p>
        </div>

        {/* Country */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-300">
            Recipient Country
          </label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            disabled={step !== "form"}
            className="w-full rounded-lg border border-white/10 bg-white/5 py-3 px-3 outline-none transition focus:border-[#0052FF]/50 disabled:opacity-50"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-[#1a1a1a]">
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Phone */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-300">
            Recipient Phone
          </label>
          <input
            type="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="+212 612 345 678"
            disabled={step !== "form"}
            className="w-full rounded-lg border border-white/10 bg-white/5 py-3 px-3 outline-none transition focus:border-[#0052FF]/50 disabled:opacity-50"
          />
        </div>

        {/* Provider */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-300">
            Mobile Money Provider
          </label>
          <div className="grid grid-cols-2 gap-2">
            {availableProviders.map((p) => (
              <button
                key={p.id}
                onClick={() => setProvider(p.id)}
                disabled={step !== "form"}
                className={`rounded-lg border p-3 text-left text-sm transition ${
                  provider === p.id
                    ? "border-[#0052FF]/50 bg-[#0052FF]/10 text-white"
                    : "border-white/10 bg-white/5 text-gray-400 hover:border-white/20"
                } disabled:opacity-50`}
              >
                <span className="mr-1">{p.logo}</span> {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* Fee breakdown */}
        <div className="space-y-2 rounded-lg bg-white/5 p-4 text-sm">
          <div className="flex justify-between text-gray-400">
            <span>Send amount</span>
            <span>${amount || "0"}</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Platform fee (0.30%)</span>
            <span>-${amount ? formatUnits(fee, 6) : "0"}</span>
          </div>
          <div className="border-t border-white/10 pt-2 flex justify-between font-medium">
            <span>LP receives</span>
            <span>${amount ? formatUnits(netAmount, 6) : "0"}</span>
          </div>
          <div className="flex justify-between text-green-400 text-xs">
            <span>You save vs Western Union</span>
            <span>~$7.70</span>
          </div>
        </div>

        {/* Submit */}
        {step === "form" && (
          <button
            onClick={handleSubmit}
            disabled={!amount || parseFloat(amount) <= 0 || !hasEnoughBalance || !recipientPhone}
            className="w-full rounded-xl bg-[#0052FF] py-3.5 font-semibold text-white shadow-lg shadow-[#0052FF]/20 transition hover:bg-[#003ECB] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!hasEnoughBalance
              ? "Insufficient USDC balance"
              : hasEnoughAllowance
                ? "Send USDC →"
                : "Approve & Send USDC →"}
          </button>
        )}

        {step === "approve" && (
          <div className="w-full rounded-xl border border-[#0052FF]/30 bg-[#0052FF]/10 py-3.5 text-center font-medium text-[#4D9AFF]">
            {isApproving ? "⏳ Confirm approval in wallet..." : "⏳ Waiting for approval confirmation..."}
          </div>
        )}

        {step === "send" && (
          <button
            onClick={handleSend}
            disabled={isCreating}
            className="w-full rounded-xl bg-[#0052FF] py-3.5 font-semibold text-white shadow-lg shadow-[#0052FF]/20 transition hover:bg-[#003ECB] disabled:opacity-50"
          >
            {isCreating ? "⏳ Confirm in wallet..." : "Confirm Send →"}
          </button>
        )}
      </div>
    </div>
  );
}
