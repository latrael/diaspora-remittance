"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { baseSepolia } from "wagmi/chains";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "DEMO_PROJECT_ID";

export const config = getDefaultConfig({
  appName: "Diaspora Remit",
  projectId,
  chains: [baseSepolia],
  ssr: true,
});
