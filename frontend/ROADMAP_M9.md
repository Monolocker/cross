# Milestone 9 roadmap: Design exploration

Status: **Exploration complete 2026-12-14 · awaiting direction choice.** The owner chose **1b** after the initial approval, with **2a–5a** unchanged. Compare discovery on M8 (`ffb4753`), A, B and C. Compare execution on M8 and C only.

## Goal

Choose a visual direction for Cross that feels familiar to prediction-market traders and works like a desktop terminal. Someone opening Discover should see why comparing venues matters. On Event, they should be able to tell what an order of a given size would cost, whether the comparison is trustworthy and what they can do next.

The owner also prioritized desktop and deferred mobile design. See the [review and local build instructions](explorations/m9/README.md) and [verification report](explorations/m9/REVIEW.md). C is recommended. No production changes are approved.

## What to test

- Discover's featured chart and grid dominate the first screen. Can a trader spot a useful comparison without opening the Price gaps tab? Does the layout still work when only one outcome has a gap?
- Event already gives the cheapest estimate prominence. Can a trader distinguish the best ask from the all-in break-even, see how the contracts differ and follow the same side and size into the ticket preview?
- Portfolio, Leaderboard and Deployers use similar headers and four-stat strips. Settings repeats guidance in side panels. What should each page emphasize if we give less space to those shared patterns?

## Decisions

1. **How many directions to explore**
   - **(a) Original recommendation.** Give A, B and C equal fidelity on Discover and Event. Review all six views alongside M8. C is the initial preference, with the same evaluation criteria as A and B.
   - **(b) Approved.** Build C in full and limit A and B to Discover sketches. Faster, but leaves their execution workflows untested.

   | Direction | Discover | Event |
   |---|---|---|
   | A · Market terminal | A dense, sortable market list with aligned venue quotes, gaps and book quality | Keep the market list in reach beside the selected book, venue costs and ticket |
   | B · Prediction market | Browse recognizable events by category, with outcome choices and venue prices grouped under each question | Lead with the event, outcomes and chart. Compare costs beside the selected outcome |
   | C · Cross hybrid | Familiar event groups with a consistent row of venue prices that can be scanned across markets | Carry the same venue order and labels into a side-by-side cost comparison linked to the book and ticket |

2. **How far to change the visual identity**
   - **(a) Recommended.** Keep the M8 dark palette, Signal Blue, trading colors, Inter and tabular JetBrains Mono. Vary navigation, ticker placement or omission, hierarchy, density, dividers, copy and venue presentation. Try each direction with the Cross name hidden to see what makes it recognizable.
   - **(b)** Also explore new fonts, a new palette and a replacement wordmark. This makes it harder to judge how much the layout itself improves the experience.

3. **Prototype depth and isolation**
   - **(a) Recommended.** Build a standalone local browser comparison under `frontend/explorations/m9/` using existing tooling and design tokens. Include side-by-side views and a full-size switch that keeps the same scenario selected. Support finding a market, opening Event, switching Yes/No, inspecting a venue and returning to the same Discover context. End at a read-only ticket preview. Mark controls outside that path as unavailable.
   - **(b)** Present static full-page mockups. They show hierarchy but cannot demonstrate continuity, keyboard use or loading transitions.

4. **How to handle data and open findings**
   - **(a) Recommended.** Use the same frozen fixture data in all three directions. Exercise [D-F1, E-F1, E-F2, E-F4 and E-F10](OPEN_FINDINGS.md) as design cases. Show proposed treatments, identify decisions that would change behavior and leave the production findings open.
   - **(b)** Reproduce the current treatment of every open finding and evaluate visual composition alone. This leaves ambiguity about whether traders can trust the proposed layouts.

   Market 1488 has recorded Yes and No estimates for **500 contracts**. Use that size for the comparison. Label any simulated loading, failure or limit example. Never extrapolate a fill, imply a comparable contract settles identically or present a testnet order as available for an unverified market.

5. **How to cover the rest of Cross**
   - **(a) Recommended.** For the recommended direction, sketch the first screen of Portfolio, Leaderboard, Trader, Deployers and Settings. Show which existing elements stay, move or disappear and why. Use these sketches to check whether the direction works beyond Discover and Event.
   - **(b)** Defer all supporting pages until the owner selects a direction. Less work now, with more uncertainty about how well the direction fits the rest of the app.

## Review criteria

Use the same discovery tasks on all four views. A and B end at Discover. Record what is visible before scrolling, the actions required and any point where the answer is ambiguous. Separate design judgment from observations made by the owner or actual traders.

| Task | What to look for |
|---|---|
| Look at Discover for five seconds | Can the reviewer identify HIP-4 and the venues being compared? What draws attention first? |
| Find the Buffalo Bills outcome and compare 500 Yes | Can the reviewer distinguish the lowest displayed ask from the lowest break-even after fees and slippage? Can they explain the settlement caveat? |
| Switch to No while prices load, then return to Discover | Does the previous estimate clear? Are side, size, market and return position unambiguous? |
| Inspect a stale, unreliable or Hyperliquid-only book | Are age, missing coverage and limits obvious? Does the layout avoid suggesting a trade is executable? |
| Work through the flow by keyboard | Are focus, reading order, prices, warnings and the active network easy to follow without relying on color alone? |

Treat misleading prices, hidden safeguards or a lost selection as blockers to recommending a direction. Compare scanability, familiarity, distinctiveness and implementation cost separately. Keep M8 elements wherever they work better.

## Steps

- [x] After approval, review M8 at desktop and phone widths. Study public examples from Polymarket, Kalshi and Hyperliquid Outcomes, with TradingView and Bloomberg as secondary references. Link sources and explain what fits Cross and what to leave behind.
- [x] Write the proposed design principles and map each review task to recorded data or an explicitly labeled simulation. Capture the M8 reference screens separately from the checked-in baselines.
- [x] Build and exercise the approved directions. Include sparse coverage, delayed quotes, stale data, an unreliable book and a comparable link with different settlement terms.
- [x] Review at **1440×900** and **390×844**, with desktop as the design target. Check narrow-screen readability, keyboard focus, contrast and the visibility of the network, 900 USDC testnet buy cap, ±5¢ band and key expiry. Keep prices in cents, use “implied probability” where applicable and show UTC before local time.
- [x] Run the Impeccable critique and audit against the prototypes. Address critical issues within the exploration, record residual findings under M9 and compare each direction with M8 using the same tasks.
- [x] Sketch the supporting pages per decision 5. Document the recommendation, trade-offs, rejected ideas and any production decisions still needed. Mark proposed guidance separately in [DESIGN.md](../DESIGN.md) and record M9 as exploration in [REDESIGN_AUDIT.md](REDESIGN_AUDIT.md).
- [x] Verify the standalone prototype separately from the app. Run the existing frontend build, lint, tests and fixture focus check. Confirm the production entry points, styles, routes, dependencies and screenshot baselines are unchanged.
- [x] Deliver the local prototype, side-by-side comparisons, full-size screenshot files, supporting sketches, review notes and checks. Update this roadmap and stop for the owner's choice of direction, including the option to combine specific elements or retain M8.

## Result for owner review

- A and B are Discover sketches. The owner changed decision 1 before implementation. C is interactive through the locked ticket and includes all five supporting sketches. Compare uses M8 captures alongside the proposals.
- Choose C, A, B, a combination or retain M8. An implementation roadmap requires a separate decision. The open production findings remain parked.
- Captures at 390px are a record of the exploration only. Desktop is the decision surface.

## Out of scope

- Production UI, routing, behavior, calculations, design-token changes or fixes to parked findings. No automatic rollout to later milestones.
- Live trading, wallet connections, signing, keys, backend or database access, fixture recapture, new dependencies or external publication.
- A complete rebrand, a mobile redesign or full implementations of the supporting pages.
