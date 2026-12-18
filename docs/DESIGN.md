# Melt design review

**Design question:** Can someone see the effect of a transfer, check the exact numbers and change their mind before changing their portfolio?

The [first release](https://github.com/PhillipVedder/melt-portfolio/tree/v1.0.0) had careful accounting and quote checks. Its map was strongest as a display. The redesign makes it the place to try a decision.

| Observation in v1                                                                 | Design response                                                                                                                                                   | How to check                                                                                        |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A brief drag and a long hold both staged the same 5%.                             | A quick drop still stages 5%. After a short grace period, a hold raises the percentage. A stream, changing shapes, the legend and the ticket show the same draft. | Drag AAPL to TSLA. Hold, then press Escape. The previous ticket and saved portfolio should survive. |
| At laptop height, reviewing a transfer could require scrolling away from the map. | A compact portfolio summary leaves room for a side-by-side map and ticket. On phones, the ticket follows the map and receives focus on drop.                      | Check a 1280 × 760 window and a 390 × 844 viewport.                                                 |
| A user thinking in portfolio weights had to calculate dollars separately.         | Target weight derives the amount at current marks. The preview follows new quotes until review locks prices.                                                      | Move AAPL from 24% to 30% in a fresh practice portfolio. The ticket should show $1,500.             |
| The scenarios page couldn't answer whether a particular transfer helped.          | The same shocks now apply to both current holdings and an unconfirmed draft. Post-shock weights use the new total.                                                | At a 20% technology drop, the proposed $1,500 move from cash to AAPL adds $300 to the loss.         |
| A visitor without credentials landed on a waiting state.                          | Practice mode has a named price source, separate persistence and a return path to Finnhub.                                                                        | Open practice without a key, confirm a transfer, reload, then return to Finnhub.                    |
| Small holdings and a mobile journal could hide important numbers.                 | Sortable columns, position details and transfer receipts expose prices, timestamps and quantities on demand.                                                      | Check a receipt on a narrow viewport and compare it with the reviewed units.                        |

## Visual Language

The dark field separates the holdings from the surrounding financial controls. A symbol keeps its color across the map, ticket and tables. Signed changes carry direction independently. A single area scale preserves relative values even when the whole group has to shrink to fit. Highlights follow the same contour as the body. Motion is cosmetic and can be paused without freezing market updates.

The ticket is also the non-drag path. Native selects, an amount field, a percentage slider and review controls cover every transfer. Keyboard interaction on the map is optional. Small positions can be selected from the legend or the table without enlarging their apparent allocation.

## References Applied

- [Impeccable, polish checklist](https://github.com/pbakaus/impeccable/blob/main/skill/reference/polish.md) informed the full-flow review, including empty, loading, error, disabled, narrow-screen and reduced-motion states. Recording the flow exposed an old ticket route during an active pour. A transient draft now drives all three displays.
- [Vercel, Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) informed visible keyboard focus, native controls, named icon buttons, tabular figures, keyboard alternatives and motion preferences.
- [Simple Icons](https://github.com/simple-icons/simple-icons) supplies selected brand paths. The table and canvas share one symbol map. Other symbols use lettermarks. Brand marks belong to their owners and do not imply endorsement.

[Practice recording](images/pour.webp) · [Finnhub workspace](images/sandbox.png) · [Mobile](images/mobile.png) · [Draft stress test](images/stress.png) · [Verification](QA.md)
