# Cross M9 · Critique and verification

## Decision evidence

C is the recommended desktop direction. A fits more outcomes into one view. B makes the tournament easiest to recognize. C is the only proposal where the user sees the three named venues and cost for a specific size without leaving Discover. See [the comparison and its limits](README.md). No user study was conducted.

| Review task | M8 evidence | M9 evidence |
|---|---|---|
| Find Buffalo | The right rail identifies the ask gap. The fixture's featured market is basketball. | A uses a row, B a football group, C the lead comparison. All three expose Buffalo on the first screen. |
| Price 500 Yes | Open the market for venue estimates. M8 already has a strong cheapest-venue summary. | C shows the figures immediately. One click opens Event. One more selects a venue for inspection. Expand the fee or settlement explanation on demand. |
| Switch side and recover | The M8 delayed-side capture clears the old figures. E-F2 still affects the production ticket handoff. | C clears the estimate on a side change and on failure. Returning to Recorded preserves No and Polymarket inspection. The Discover control restores the search, focused row and scroll position. |
| Missing or unreliable data | M8 screenshots include a single venue, old data and unreliable depth. | No single-venue winner, no ranking while quotes load or fail, and no executable estimate for the unreliable sample. The cap scenario is a separate example. |
| Keyboard | Existing production fixture check passed 667 stops on 13 paths. | Slash search, empty-state recovery, Up/Down in rows, Enter, venue selection, fee and rule disclosure, and chart steps were exercised. Programmatic focus and accessible names are not a screen reader test. |

## Impeccable critique · two independent assessments

The pre-fix design review scored **28/40**. Status and recognition each scored 2/4. The other eight heuristics scored 3/4. These scores describe the first render. There was no second full score.

The three P1 findings were conflicting snapshot times, context loss after failed reads, and unlabeled spoken price fields. M9-1 through M9-3 record the prototype fixes. The review also prompted consistent cost columns, readable fee assumptions, labeled estimated fills, an explicit Yes-only history, arrow navigation, a static single-venue quote, and more precise depth levels. The final reviewer checked the four requested corrections and marked all four resolved. Those checks covered inspection versus ticket scope, seven-day trend color, visible UTC times and the placement of event context below the outcome heading.

The separate detector scanned the sources and eight browser views with the CLI. Its initial 14 hits were nine Inter alerts, four chart-grid advisories and one short final line. Inter is intentional. The chart gridlines carry scale. The venue note was split into a separate settlement line. The prototype security policy restricts external scripts, so the review used no injected overlay.

## Technical audit

| Dimension | Score | Evidence and limits |
|---|---:|---|
| Accessibility | 3/4 | Recorded keyboard paths and focus checks passed. The sampled opaque text/background pairs reached at least 6.2:1. This excludes artwork, blending and untested states. Red and green color-vision simulations retained the labels. |
| Performance | 3/4 | Standalone file opens offline. Two embedded M8 reference images account for most of its size. No production performance inference. |
| Theming | 4/4 | The builder reads M8 tokens without changing them. The dark theme and existing font families are retained. Offline fonts may fall back. |
| Responsive design | 2/4 | Checked desktop layouts at 1024, 1280, 1440 and 1920px. Narrow captures are included for reference. Further mobile work was deferred by the owner. |
| Implementation integrity | 3/4 | Tested recorded side switching, delayed reversal, failed reads, all nine sample tickets, keyboard return and desktop touch emulation. The preview has no signing or live handoff. |
| **Total** | **15/20** | **Desktop prototype.** No production release assessment. |

## Verification and recommended next decision

The standalone build, strict TypeScript and five display tests passed. The frontend build, lint and all 317 production tests passed. Vite still warns about the existing large production chunk. The isolated browser build warns about Lucide client directives. All 26 fresh M8 controls matched at the repository threshold. The two existing PF-6 cases were outside that sample. No baselines were written.

Choose a direction before designing production integration. Keep the currently parked findings open. Validate coverage and ranking policy and run the usability checks in M9-6 and M9-7 before treating this as evidence of trader preference. No physical devices, assistive technology session, backend, database or live trading were used.
