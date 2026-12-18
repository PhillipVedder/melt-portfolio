# Changelog

## 2.0.0 - 2026-12-18

[Interactive practice demo](https://phillipvedder.github.io/melt-portfolio/) · [Compare with v1.0.0](https://github.com/PhillipVedder/melt-portfolio/compare/v1.0.0...v2.0.0)

- Rebuilt the responsive allocation map with proportional animated shapes, stable stock marks, value/weight/day labels and an expanded view.
- Added hold-to-pour, cumulative Space staging, target weights, a live preview, and undo from the transfer ticket.
- Added a separate, fixed-price practice portfolio that can be used without credentials.
- Connected unconfirmed transfers to price shocks, corrected post-shock weights, and added position details, sortable holdings and journal receipts.
- Preserved the v1 storage and backup format. Restricted provider error text, expanded the key scan, updated dependencies and added regression coverage.
- Added a [design review](docs/DESIGN.md), a practice recording, provider screenshots and a [verification record](docs/QA.md).

- Published a static practice build with its own browser test. Added a macOS launcher and recovery instructions for opening the project file directly.
- Fixed an expired after-hours trade blocking updated closing prices. A recent stream trade still wins.

## 1.0.0 - 2026-09-30

First public portfolio release of Melt.

### Included

- Four connected workspaces: proportional slime sandbox, holdings, price-shock scenarios, and transfer activity.
- Drag and keyboard transfer staging with exact-dollar review, expiring price locks, fractional shares, and unit-preserving undo.
- Real Finnhub quotes through a server-side REST/WebSocket adapter and same-origin event stream. Credentials never enter the browser bundle.
- Decimal accounting, validated local persistence, portable JSON backups, and CSV exports.
- Responsive controls, reduced-motion support, and keyboard-accessible alternatives to canvas interactions.
- Actual application screenshots, architecture and product notes, an independent Ponytail-assisted review record, and contributor/security guidance.

### Verification

- 45 unit/provider/regression tests and 14 deterministic Chromium browser tests.
- Strict TypeScript, production build, formatting, and clean-runner GitHub Actions checks passed.
- Accessibility, viewport overflow, and canvas-pixel checks included in the browser suite.
- Local configured-key scan passed; dependency audit reported no known vulnerabilities at release verification.

See the [v1 verification record](https://github.com/PhillipVedder/melt-portfolio/blob/v1.0.0/docs/QA.md) for evidence and the scope of testing.

### Boundaries

This is a local-only, virtual-money application, not a brokerage or investment-advice service. A personal Finnhub key is required to run the market feed. No public shared-key demo is hosted. Fees, taxes, corporate actions, historical backtests, and multi-tab transaction coordination are outside this release. Automated browser coverage is Chromium; full assistive-technology and physical-device testing remain outstanding.
