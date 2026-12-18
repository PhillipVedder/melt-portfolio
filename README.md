<h1 align="center">
  <img src="public/melt.svg" width="36" alt="" />
  Melt
</h1>

<p align="center">
  <strong>Market Exposure &amp; Learning Tool</strong><br />
  Pour virtual dollars between stocks. See how a decision changes your exposure.
</p>

<p align="center">
  <strong><a href="https://phillipvedder.github.io/melt-portfolio/">Open the interactive demo</a></strong>
  &nbsp; · &nbsp; <a href="#quick-start">Run locally</a>
  &nbsp; · &nbsp; <a href="docs/ARCHITECTURE.md">Architecture</a>
  &nbsp; · &nbsp; <a href="docs/QA.md">Test results</a>
</p>

[![Animated practice portfolio showing Apple shrinking and Tesla growing as the transfer ticket updates](docs/images/pour.webp)](https://phillipvedder.github.io/melt-portfolio/)

_The recording shows a $2,640 draft from Apple to Tesla. Apple falls from 24% to 13.4% of the portfolio. Tesla rises from 12% to 22.6%. The total stays at $25,000._

## Try a decision

**What would a 20% drop in technology stocks cost if you moved another $1,500 into Apple?**

1. Open the [practice sandbox](https://phillipvedder.github.io/melt-portfolio/) with its starting portfolio. No sign-in or API key needed.
2. Keep **Cash → AAPL** selected, choose **Set target %** and enter **30**. Melt converts that weight to dollars.
3. Choose **Preview → Stress test → Technology −20%**. Both portfolios face the same shock.

| Starting portfolio         | After the shock |  Change |
| :------------------------- | --------------: | ------: |
| Current holdings           |         $22,100 | −$2,900 |
| With the proposed transfer |         $21,800 | −$3,200 |

The proposed move adds **$300** to the hypothetical loss. Go back to the transfer to change the amount or cancel. Nothing is booked until you confirm.

## Inside Melt

Every holding has a colour and a liquid shape. Its **area** tracks market value. The map, transfer ticket and holdings table draw from the same portfolio, so you can explore by feel and check the exact numbers before committing.

| Workspace                            | What to try                                                                                                                                                             |
| :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Sandbox](docs/images/sandbox.png)   | Drag one holding onto another. A quick drop stages 5% of the source. Hold to pour more, or enter a dollar amount. Switch labels between value, weight and daily change. |
| [Holdings](docs/images/holdings.png) | Search 12 supported US stocks, inspect fractional shares and previous closes, check sector concentration or export CSV.                                                 |
| [Scenarios](docs/images/stress.png)  | Apply a broad market shock, isolate technology or change a single stock. Compare the current portfolio against a draft.                                                 |
| [Activity](src/Activity.tsx)         | Inspect the recorded prices and unit changes on a receipt. Undo restores the original quantities, even if prices have moved.                                            |

<details>
<summary><strong>View the workspace, stress test and transfer review</strong></summary>

### Portfolio and transfer ticket

![Portfolio with Finnhub quotes and a linked transfer ticket](docs/images/sandbox.png)

### Comparing a $1,000 draft against the same technology shock

![Draft comparison showing $200 of additional hypothetical loss](docs/images/stress.png)

### Review before committing

![Review with quoted unit prices and a countdown](docs/images/transfer.png)

[Mobile layout](docs/images/mobile.png) · [Holdings and sectors](docs/images/holdings.png) · [Price shocks](docs/images/scenarios.png)

The recording uses fixed practice prices. The screenshots capture the local app at a point in time and do not report current quotes.

</details>

**Keyboard and touch.** Use the ticket for every transfer without dragging. With the map focused, use arrow keys to highlight a holding, Enter to select the source and Space over a destination to add 5% at a time. Escape cancels a pour. You can pause the motion without stopping price updates.

## Engineering decisions

**TypeScript · React · Canvas 2D · D3 · Node.js · Express · Vitest · Playwright**

| Design problem                                  | Implementation                                                                                                                                                                                                                    |
| :---------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How can an irregular shape encode value fairly? | [The renderer](src/liquid.ts) scales radius with the square root of value. D3 resolves collisions and the entire group rescales together when space is tight. Small positions stay proportionate.                                 |
| How can a gesture stay reversible?              | [The field](src/BlobField.tsx) emits a temporary draft. [The projection](src/marketView.ts) computes new values and weights without changing the ledger. Preview remains separate from confirmation.                              |
| What happens when a price moves during review?  | [The accounting model](src/domain.ts) uses decimal arithmetic for shares and transfers. A 30-second lock preserves the reviewed prices. Confirmation checks freshness again. **Max** moves all units, including fractional cents. |
| How does the market feed recover?               | [One Node adapter](server/market.ts) combines Finnhub WebSocket trades with REST polling and sends snapshots over server-sent events. It distinguishes the last trade from the last successful price check.                       |
| Can the demo run safely without a server?       | [The Pages build](.github/workflows/ci.yml) contains only static assets and fixed prices. [A browser test](tests/e2e/demo.spec.ts) checks the published path, request boundaries, transfer and reload.                            |

[Design critique](docs/DESIGN.md) · [Accounting and architecture](docs/ARCHITECTURE.md) · [Product brief](docs/PRODUCT.md) · [Release history](CHANGELOG.md)

## Quick start

The **[public demo](https://phillipvedder.github.io/melt-portfolio/)** runs immediately. For local development or Finnhub quotes, install Node.js 22.18 or newer.

```bash
git clone https://github.com/PhillipVedder/melt-portfolio.git
cd melt-portfolio
npm ci
npm run dev
```

Open [local practice mode](http://127.0.0.1:4317/?practice=1). On macOS, after installation, you can also double-click **Open Melt.command** and keep its Terminal window open.

**Optional market feed.** Create `.env` from [the example](.env.example), set `FINNHUB_API_KEY` to your [own key](https://finnhub.io/register), restart the dev server and open [the market workspace](http://127.0.0.1:4317/). The Node service runs on loopback port 4318. Never prefix the key with `VITE_`. Access and quote delays depend on your provider plan.

Practice and Finnhub portfolios have separate browser storage. Export a JSON backup from **Workspace settings** before clearing site data. Only import trusted Melt backups. Imported journal entries are read-only.

## Verification

[![Quality checks](https://github.com/PhillipVedder/melt-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/PhillipVedder/melt-portfolio/actions/workflows/ci.yml)

```bash
npm run check                    # Strict typecheck, production build and Vitest
npx playwright install chromium
npm run test:e2e                 # Build the static demo and run Chromium tests
npm run format:check
npm run security:check           # Scan for the locally configured key, if present
npm audit
```

The [verification record](docs/QA.md) covers accounting invariants, quote failures, storage recovery, keyboard interaction, accessibility checks and canvas pixels across screen sizes. CI uses no market credentials. An [optional provider smoke test](tests/e2e/live.spec.ts) refreshes the documentation screenshots with `MELT_CAPTURE_LIVE=1 npm run test:e2e -- tests/e2e/live.spec.ts`.

## Scope

Melt is an educational, virtual USD sandbox. It has no brokerage connection and offers no investment advice. Price shocks are arithmetic scenarios, not forecasts. The previous-close comparison uses today's quantities, not realised daily profit. Fees, spreads, corporate actions, taxes and historical backtesting are outside the model.

Use one tab per portfolio. Storage is local and unencrypted. The journal retains up to 100 entries. The public demo never requests a Finnhub key. See [security and deployment](SECURITY.md) before running the market adapter.

---

Built by **[Phillip Vedder](https://github.com/PhillipVedder)** with AI assistance. [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE) · [Original v1 review](docs/REVIEW.md)
