"use client";

import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseUnits, formatUnits } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { MOCK_USDC_ADDRESS, MOCK_USDC_ABI } from "@/lib/contracts";

export default function FaucetPage() {
  const { address, isConnected } = useAccount();
  const [amount, setAmount] = useState("1000");

  const { data: balance, refetch } = useReadContract({
    address: MOCK_USDC_ADDRESS,
    abi: MOCK_USDC_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash });

  function handleMint() {
    const parsedAmount = parseUnits(amount, 6);
    writeContract({
      address: MOCK_USDC_ADDRESS,
      abi: MOCK_USDC_ABI,
      functionName: "faucet",
      args: [parsedAmount],
    });
  }

  // Refetch balance after successful mint
  if (isSuccess) {
    refetch();
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center gap-6 py-24">
        <h1 className="text-3xl font-bold">USDC Faucet</h1>
        <p className="text-gray-400">Connect your wallet to get test USDC</p>
        <ConnectButton />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg py-16">
      <div className="card p-8">
        <div className="mb-6 text-center">
          <div className="mb-3 text-5xl">🚰</div>
          <h1 className="text-2xl font-bold">MockUSDC Faucet</h1>
          <p className="mt-1 text-sm text-gray-400">
            Mint test USDC tokens on Base Sepolia for demo purposes
          </p>
        </div>

        <div className="mb-4 rounded-lg bg-white/5 p-4 text-center">
          <p className="text-xs text-gray-500">Your Balance</p>
          <p className="text-2xl font-bold">
            {balance !== undefined ? formatUnits(balance, 6) : "—"} USDC
          </p>
        </div>

        <div className="mb-6">
          <label className="mb-1.5 block text-sm font-medium text-gray-300">
            Amount to mint
          </label>
          <div className="relative">
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 py-3 px-3 pr-16 text-lg font-medium outline-none transition focus:border-[#0052FF]/50"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
              USDC
            </span>
          </div>
          <div className="mt-2 flex gap-2">
            {["100", "500", "1000", "5000"].map((v) => (
              <button
                key={v}
                onClick={() => setAmount(v)}
                className="rounded-md border border-white/10 px-3 py-1 text-xs text-gray-400 transition hover:bg-white/5"
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleMint}
          disabled={isPending || !amount || parseFloat(amount) <= 0}
          className="w-full rounded-xl bg-[#0052FF] py-3.5 font-semibold text-white shadow-lg shadow-[#0052FF]/20 transition hover:bg-[#003ECB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "⏳ Confirm in wallet..." : `Mint ${amount} USDC`}
        </button>

        {isSuccess && hash && (
          <div className="mt-4 rounded-lg border border-green-400/20 bg-green-400/5 p-3 text-center text-sm text-green-400">
            ✅ Minted successfully!{" "}
            <a
              href={`https://sepolia.basescan.org/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              View on BaseScan ↗
            </a>
          </div>
        )}

        <div className="mt-6 rounded-lg border border-yellow-400/20 bg-yellow-400/5 p-3 text-xs text-yellow-400/80">
          ⚠️ This is a <strong>mock USDC token</strong> deployed for testing on Base Sepolia. It
          has no real value. In production, the contract would interact with the official Circle
          USDC contract. See the{" "}
          <a href="https://github.com" className="underline">
            README
          </a>{" "}
          for details.
        </div>
      </div>
    </div>
  );
}
