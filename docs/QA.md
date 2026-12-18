# Verification Record

Redesign verified locally on December 18, 2026. This is evidence of tested behavior, not a guarantee that the application has no bugs.

Historical baseline only. The [first public GitHub Actions run](https://github.com/PhillipVedder/melt-portfolio/actions/runs/36673782964) also passed on September 30, 2026, using a clean Ubuntu runner and Node.js 22. It verified installation from the lockfile, typecheck, production build, 45 unit/provider tests, formatting, and 14 deterministic Chromium tests. The live-provider test was intentionally skipped; no Finnhub secret was supplied to CI.

## Automated Checks

| Check                                                     | Result                                                                |
| --------------------------------------------------------- | --------------------------------------------------------------------- |
| TypeScript strict typecheck and Vite production build     | Passed                                                                |
| Domain, provider, and independent-review regression tests | 58 passed, including layout and closed-market checks                  |
| Deterministic Chromium browser suite                      | 25 passed                                                             |
| Real-provider smoke test                                  | Passed separately, with the configured Finnhub account                |
| Axe WCAG 2 A/AA and 2.1 AA checks                         | No automated violations on Sandbox, Holdings, Scenarios, and Activity |
| Viewport overflow and canvas painted-pixel checks         | Passed at 1440, 820, 390, and 320 CSS pixels wide                     |
| Reduced-motion pixel stability                            | Passed                                                                |
| Dependency audit                                          | 0 known vulnerabilities at verification time                          |
| Configured-key scan                                       | Key absent from public source and production assets                   |
| Prettier check                                            | Passed                                                                |

The optional live test is skipped in the default suite and CI, deliberately. It requires provider access and is run explicitly when refreshing documentation screenshots. The browser suite intercepts the feed with deterministic fixtures. It also exercises opt-in practice mode and checks that its storage does not touch the Finnhub portfolio.

The [static demo test](../tests/e2e/demo.spec.ts) serves the production demo bundle from a temporary server under the project path. It checks the initial display, transfer, reload and local setup link, and rejects requests outside that path. [Startup tests](../tests/e2e/launch.spec.ts) cover direct file navigation with the server available and unavailable.

## User Flows Exercised

- Exact cash-to-stock transfers, confirmation, cancellation, reload persistence, journal display, and unit-preserving undo.
- Short drops, sustained pours with a synchronized ticket, Escape cancellation and repeated Space increments through 100%.
- Target allocations, quote changes during editing, and a price-locked review while subsequent quotes continue to arrive.
- Stress comparison with and without an unconfirmed transfer, position inspection, receipt details, empty search, sorting and mobile focus.
- Invalid/overdrawn amounts, same-asset transfers, missing and stale quotes, invalid symbols, and 30-second lock expiry.
- Full-position Max transfers, including the domain regression for fractional-cent values.
- Stock search/add, reset confirmation, CSV download, invalid backup rejection, and valid backup replacement.
- Corrupt persisted JSON preservation with explicit recovery/reset, and unavailable-storage handling.
- Scenarios that change hypothetical value without changing real holdings; reset of shocks.
- Keyboard modal dismissal and focus restoration.
- Desktop, tablet, and mobile screenshots, visible canvas content, and no horizontal page overflow.

## Real-Data and Visual Checks

The local Finnhub service returned quotes for all five starter stocks. A closed-market regression covers expired after-hours values, recent stream trades and unknown market status. The UI displayed the provider-reported market session separately from the stream connection. A sustained SSE check received both an initial snapshot and a later refreshed snapshot; no API key was exposed in that output.

The live smoke test checks the startup ledger separately from the current mark. During an open market, a trade can arrive before an assertion on the rendered balance. Tests using controlled quotes still check exact values.

The PNG screenshots show the sandbox, holdings, scenarios, draft comparison, transfer review and mobile layout with provider data. The [practice recording](images/pour.webp) shows an uncommitted pour. Neither is a current quote claim. Automated pixel checks cover motion, pause, label changes, reduced motion and a minimum painted area. The layout suite checks common area scale, bounds and separation with starter, concentrated and thirteen-asset portfolios.

## Original v1 Review

The independent review predates this redesign. A separate sub-agent used the authentic, commit-pinned Ponytail review skill plus a distinct correctness/security/accounting audit. It reproduced eight issues with regression tests and identified additional storage, server-boundary, and accessibility issues. Those fixes and the independent recheck are recorded in [REVIEW.md](REVIEW.md).

## Known Limits

- Automated browser coverage is Chromium. Firefox, Safari, physical phones and assistive-technology user testing are not claimed.
- Axe checks do not certify full WCAG compliance. Manual screen-reader testing remains outstanding.
- Long-running upstream outages, exchange event timing, rare message sequences, and all possible corporate actions are not exhaustively tested.
- Corporate actions, multi-currency portfolios, fees, taxes, real executions, and multi-tab transactional consistency are outside this release's scope.
- The upstream Zod package emits harmless pure-annotation warnings during the production build; compilation completes successfully.
