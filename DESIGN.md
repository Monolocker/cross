---
name: Cross
description: A dark, dense trading terminal for comparing and trading prediction markets across HIP-4, Polymarket and Kalshi.
colors:
  bg: "#0e1014"
  bg-sunk: "#0b0d11"
  surface: "#15181e"
  raised: "#1b1f27"
  raised-2: "#1f2430"
  row-hover: "#181c24"
  line: "#222731"
  line-soft: "#1d2129"
  line-strong: "#2e3440"
  fg: "#e7e9ee"
  fg-2: "#c9cdd4"
  fg-3: "#9aa1ad"
  fg-4: "#8a92a0"
  primary: "#6e8bff"
  primary-text: "#9db5ff"
  primary-soft: "#1e2a4a"
  primary-tint: "#142036"
  primary-line: "#27407a"
  on-primary: "#0b0d12"
  up: "#3fcf8e"
  up-text: "#5fdca2"
  up-soft: "#13291f"
  down: "#f07167"
  down-text: "#f59a92"
  down-soft: "#311816"
  warn: "#f5b54a"
  warn-text: "#e4d3b0"
  warn-soft: "#2e2410"
  warn-line: "#4a3a17"
  venue-hl: "#9db5ff"
  venue-hl-soft: "#1e2a4a"
  venue-pm: "#5ec8e0"
  venue-pm-soft: "#0f2a30"
  venue-ks: "#d3d7de"
  venue-ks-soft: "#262a31"
  series-1: "#00a888"
  series-2: "#9887ef"
  series-3: "#e76624"
typography:
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: "34px"
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "28px"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  dense:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0.01em"
  badge:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "16px"
  number:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontFeature: "'tnum' 1, 'lnum' 1"
rounded:
  control: "4px"
  panel: "6px"
spacing:
  half: "4px"
  "1": "8px"
  "2": "16px"
  "3": "24px"
  "4": "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 12px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg-2}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 12px"
  button-buy:
    backgroundColor: "{colors.up}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "36px"
  button-sell:
    backgroundColor: "{colors.down}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "36px"
  table-row:
    height: "32px"
    padding: "0 8px"
  table-header:
    backgroundColor: "{colors.bg-sunk}"
    textColor: "{colors.fg-3}"
    typography: "{typography.label}"
    height: "32px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "16px"
  input:
    backgroundColor: "{colors.bg-sunk}"
    textColor: "{colors.fg}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 8px"
---

# Design System: Cross

[Full design guide](.impeccable/design-full.md) · [Product brief](PRODUCT.md)

Keep cross-venue costs, freshness and book quality together. Show the network and ticket safeguards wherever traders can act. Mainnet estimates and Hyperliquid Testnet orders stay separate. Preserve working URLs and design for loading, empty, stale and error states.

The [M9 exploration](frontend/explorations/m9/README.md) established C’s composition, A’s numerical alignment and B’s recognizable markets. Production decisions are in [M10 shell](frontend/ROADMAP_M10.md), [M11 Discover](frontend/ROADMAP_M11.md), [M12 Event and execution](frontend/ROADMAP_M12.md), [M13 supporting workspaces](frontend/ROADMAP_M13.md) and [M14 consolidation](frontend/M14_REVIEW.md).

<!-- impeccable:design-map -->
Name: Cross
Colors: bg #0e1014, bg-sunk #0b0d11, surface #15181e, raised #1b1f27, raised-2 #1f2430, row-hover #181c24, line #222731, line-soft #1d2129, line-strong #2e3440, fg #e7e9ee, fg-2 #c9cdd4, fg-3 #9aa1ad, fg-4 #8a92a0, primary #6e8bff (+24 more in the frontmatter)
Fonts: system UI face (title, heading, body, dense, label, badge, number)
Spacing: half 4px, 1 8px, 2 16px, 3 24px, 4 32px
Radius: control 4px, panel 6px
North Star: "The Quiet Terminal"
Rules:
- The Meaning Rule. Green and red mean up/down or buy/sell; amber means warning; Signal Blue means interactive or selected.
- The AA Rule. Every text/background pair meets WCAG AA (4.5:1, or 3:1 for text ≥ 18.66px bold / 24px).
- The Series Rule. Series colors mean "this line is that outcome" and nothing else.
- The One Amber Rule. Amber belongs to warnings.
- The Tabular Number Rule. Every number (prices, sizes, PnL, volume, percentages, times, addresses) uses tabular lining figures and carries `font-mono tabular-nums` (the same system face), right-aligned in tables.
- The Cents Rule. Prices are cents (63¢).
- The UTC Rule. Times show UTC first and the viewer's local time second (the existing `TimeValue` behavior).
Don't:
- Don't use gradients, glow, glassmorphism or purple-AI styling.
- Don't use shadows for depth on in-page content.
- Don't nest a panel inside a panel.
- Don't use color decoratively, or amber for anything but warnings.
- Don't call a price a "probability" or "chance".
- Don't add a sixth type size, a third radius, or off-grid spacing.
- Don't change behavior in `frontend/src/features/`, `frontend/src/api/`, `frontend/src/hooks/`, `frontend/src/types/` or `frontend/src/utils/`.
- Don't weaken trading safeguards, move the agent key out of sessionStorage, or send a private key to the backend.
- Don't add Next.js, Redux or another state library; ask before adding any dependency not already approved.
Map: frontend/src/styles/tailwind.css
Map: frontend/index.html
Map: PRODUCT.md
Map: frontend/src/components/market/fallback.ts
Map: frontend/src/components/market/askFormat.ts
Map: frontend/src/components/market/askTime.ts
Map: frontend/src/components/event/latestAsk.ts
Map: frontend/src/components/shell/location.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
