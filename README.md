# Diaspora Remit — Cross-Border Remittance on Base

> **EthDenver 2026 Hackathon Project**
> Send money from the US or Europe to North Africa in minutes. 0.3% fee vs 6–8% with traditional services.

![Base](https://img.shields.io/badge/Base-0052FF?style=for-the-badge&logo=coinbase&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-363636?style=for-the-badge&logo=solidity&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white)

---

## Problem

The North African diaspora — 6M+ Algerians, 5M+ Moroccans, and millions more living across the US, France, Germany, and the UK — sends an estimated **$50 billion home every year**. They lose **$3–4 billion** in fees and FX markups to incumbents like Western Union and bank wires. Mobile money (BaridiMob, CCP, Orange Money, Wafacash) works great locally but doesn't bridge borders.

## Solution

**Diaspora Remit** uses stablecoin escrow on Base L2 to bridge crypto wallets and mobile money:

1. **Sender** deposits USDC into an on-chain escrow contract from any wallet in the US or Europe
2. **Liquidity Provider** (local operator) sees the order and delivers local currency via mobile money (BaridiMob, CCP, Orange Money, Wafacash, etc.)
3. **Escrow releases** USDC to the LP once they confirm payout on-chain

A small platform fee (0.30% — ~$0.30 on $100) covers gas costs. Total cost is **95%+ cheaper** than traditional remittance services.

```
┌──────────┐     USDC      ┌──────────────┐    Local     ┌──────────────┐
│  Sender  │ ──────────── > │   Escrow     │  currency   │  Recipient   │
│(US / EU) │                │  (Base L2)   │ <────────── │(DZ / MA / TN)│
└──────────┘                └──────┬───────┘  via mobile  └──────────────┘
                                   │          money
                                   │ USDC
                                   ▼
                            ┌──────────────┐
                            │  Liquidity   │
                            │  Provider    │
                            └──────────────┘
```

## Demo Corridors

The demo supports two primary corridors (Algeria default, Morocco secondary):

| Source | Destination | Provider | Rate | Fee (Diaspora Remit) | Fee (Western Union) |
|---|---|---|---|---|---|
| 🇺🇸 USA / 🇫🇷 France | 🇩🇿 **Algeria** | BaridiMob, CCP | 1 EUR ≈ DA 145 | **0.30%** | ~7% |
| 🇩🇪 Germany / 🇬🇧 UK | 🇲🇦 **Morocco** | Orange Money, CIH, Wafacash | 1 EUR ≈ MAD 10.8 | **0.30%** | ~7% |
| 🇨🇦 Canada | 🇹🇳 Tunisia | Moov Money | 1 CAD ≈ DT 2.3 | **0.30%** | ~7% |

**Example:** sending $200 from the US to Algeria — Western Union charges ~$14. Diaspora Remit charges **$0.60**.

| | Traditional (Western Union) | Diaspora Remit |
|---|---|---|
| **Fee** | ~$14 (7%) | ~$0.60 (0.30%) |
| **Speed** | 1–3 business days | < 5 minutes |
| **FX markup** | 2–4% above mid-market | 0% (USDC pegged) |

## Tech Stack

| Layer | Technology |
|---|---|
| **Smart Contracts** | Solidity 0.8.28, OpenZeppelin (ReentrancyGuard, ERC20) |
| **Development** | Hardhat 2, hardhat-toolbox |
| **Blockchain** | Base Sepolia (testnet) |
| **Stablecoin** | MockUSDC (see note below) |
| **Frontend** | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 |
| **Wallet** | RainbowKit, wagmi v2, viem |

## ⚠️ MockUSDC — Why Not Real USDC?

Circle does not provide a public faucet for USDC on Base Sepolia. To enable a fully functional demo without requiring testnet USDC from external sources, we deployed a **MockUSDC** contract:

- Standard ERC20 with **6 decimals** (matches real USDC)
- Public `mint()` and `faucet()` functions — anyone can mint test tokens
- Token symbol is `USDC` and name is `USD Coin (Mock)`
- The frontend includes a **Faucet page** (`/faucet`) to mint test tokens easily

**In production**, the `MockUSDC` address would be replaced with the [official USDC contract on Base](https://developers.circle.com/stablecoins/usdc-on-main-networks) (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`). No contract changes needed — just swap the address.

## Deployed Contracts (Base Sepolia)

| Contract | Address |
|---|---|
| RemittanceEscrow | [`0x5D00944A236f5F4C81f50f2a31A43c8359E8299A`](https://sepolia.basescan.org/address/0x5D00944A236f5F4C81f50f2a31A43c8359E8299A#code) |
| MockUSDC | [`0xCBADEB039eCA1293b1979D57BA8bD479d8065a9F`](https://sepolia.basescan.org/address/0xCBADEB039eCA1293b1979D57BA8bD479d8065a9F#code) |

Both contracts are **verified on BaseScan**.

## Project Structure

```
diaspora-remittance/
├── contracts/
│   ├── RemittanceEscrow.sol    # Core escrow contract with platform fee
│   └── MockUSDC.sol            # Mock USDC for testnet demo
├── scripts/
│   └── deploy.js               # Deploys both contracts, approves demo LP
├── test/
│   └── RemittanceEscrow.test.js  # 21 tests covering all flows
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx          # Landing page
│       │   ├── send/page.tsx     # Sender flow
│       │   ├── provider/page.tsx # LP dashboard
│       │   └── faucet/page.tsx   # MockUSDC faucet
│       ├── components/
│       │   └── Navbar.tsx
│       └── lib/
│           ├── contracts.ts      # ABIs + addresses
│           ├── providers.ts      # Mock mobile money providers
│           └── wagmi.ts          # Chain config
├── hardhat.config.js             # Base Sepolia network config
└── .env.example                  # Required environment variables
```

## Getting Started

### Prerequisites

- Node.js 18+
- A wallet (MetaMask, Coinbase Wallet, etc.)
- Base Sepolia ETH for gas ([faucet](https://www.coinbase.com/faucets/base-ethereum-goerli-faucet))

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd diaspora-remittance
npm install
cd frontend && npm install && cd ..
```

### 2. Environment Setup

```bash
# Root — for contract deployment
cp .env.example .env
# Edit .env: add DEPLOYER_PRIVATE_KEY, BASE_SEPOLIA_RPC_URL, BASESCAN_API_KEY

# Frontend
cp frontend/.env.example frontend/.env.local
# Edit frontend/.env.local: add NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
```

### 3. Run Tests

```bash
npm test
# All 21 tests should pass
```

### 4. Deploy to Base Sepolia

```bash
npm run deploy:base-sepolia
```

The script will:
- Deploy MockUSDC
- Deploy RemittanceEscrow (with 30 bps fee)
- Approve a demo LP address (if `DEMO_LP_ADDRESS` is set in `.env`)
- Mint 10,000 test USDC to the deployer
- Attempt contract verification on BaseScan

After deployment, copy the addresses into `frontend/.env.local`.

### 5. Run Frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Flow

### As Sender (US / Europe 🌍)
1. Go to `/faucet` → mint yourself 1000 test USDC
2. Go to `/send` → enter $100, recipient phone (`+213 5...`), select **Algeria** & **BaridiMob** (default)
3. Or switch to **Morocco** and choose **Orange Money** or **Wafacash**
4. Approve USDC spend → confirm the `createRemittance` transaction
5. See confirmation with status timeline, fee breakdown, BaseScan link, and mock SMS notification

### As Liquidity Provider (Algeria 🇩🇿 / Morocco 🇲🇦)
1. Go to `/provider` → connect the approved LP wallet
2. See the pending order in the queue with recipient phone, provider, and age
3. *(Off-chain)* Send DZD/MAD to recipient via BaridiMob / CCP / Orange Money
4. Click **Confirm** → escrow releases USDC to your wallet
5. See your settled total update in the KPI strip

## Smart Contract Details

### RemittanceEscrow

| Function | Description |
|---|---|
| `createRemittance(...)` | Sender locks USDC. Platform fee deducted. |
| `completeRemittance(id)` | LP confirms mobile money sent. Gets USDC. |
| `cancelRemittance(id)` | Sender cancels. Full refund (amount + fee). |
| `approveProvider(addr)` | Owner approves an LP. |
| `revokeProvider(addr)` | Owner revokes an LP. |
| `updatePlatformFee(bps)` | Owner adjusts fee (capped at 1%). |
| `withdrawFees()` | Owner withdraws accumulated platform fees. |

### Platform Fee

- Set at deployment: **30 basis points (0.30%)**
- Capped at **100 basis points (1.00%)** — hard-coded maximum
- Purpose: **covers gas costs** for on-chain fund transfers only
- On cancellation: **fully refunded** to sender
- Owner can withdraw accumulated fees via `withdrawFees()`

## Assumptions & Limitations

### Assumptions Made

1. **Single LP per remittance** — Each remittance is assigned to one specific LP at creation time. In production, an order book or matching system would be needed.
2. **Off-chain mobile money** — The actual mobile money transfer happens off-chain. The LP is trusted to send local currency before clicking "Complete." In production, this would integrate with mobile money APIs (Orange Money API, etc.) and potentially use an oracle for confirmation.
3. **Mock exchange rates** — The exchange rates shown in the UI (e.g. 1 USD ≈ DA 134, 1 EUR ≈ MAD 10.8) are hardcoded mocks. Production would use a price oracle (Chainlink, API3, etc.).
4. **Owner = LP for demo** — The deploy script uses the contract owner as the fallback LP. For a real demo with two separate flows, set `DEMO_LP_ADDRESS` in `.env` to a second wallet address.
5. **No KYC/AML** — This is a hackathon prototype. Production would require identity verification, transaction limits, and compliance with local regulations.
6. **No dispute resolution** — If the LP doesn't pay, the sender must cancel. Production would include timeouts, escrow expiry, and arbitration.
7. **MockUSDC not real USDC** — See the [MockUSDC section](#️-mockusdc--why-not-real-usdc) above.

### What You Need to Do to Test on Testnet

1. **Get a wallet** — Install MetaMask or Coinbase Wallet
2. **Get Base Sepolia ETH** — Use the [Coinbase faucet](https://www.coinbase.com/faucets/base-ethereum-goerli-faucet) or [Base faucet](https://docs.base.org/docs/tools/network-faucets/)
3. **Export your private key** — Put it in `.env` as `DEPLOYER_PRIVATE_KEY` (never share this)
4. **Get a WalletConnect Project ID** — Free at [cloud.walletconnect.com](https://cloud.walletconnect.com) — put in `frontend/.env.local`
5. **(Optional) Get a BaseScan API key** — Free at [basescan.org](https://basescan.org/myapikey) — for contract verification
6. **(Optional) Set up a second wallet** — For demoing both sender and LP flows. Put its address in `.env` as `DEMO_LP_ADDRESS`

### To Show the Demo to Others

1. Deploy contracts with `npm run deploy:base-sepolia`
2. Update `frontend/.env.local` with deployed addresses
3. Run `cd frontend && npm run dev` (or deploy to Vercel)
4. Share the URL — anyone with a wallet and Base Sepolia ETH can:
   - Mint test USDC at `/faucet`
   - Send a remittance at `/send`
   - Complete remittances at `/provider` (if approved as LP)

## License

MIT
