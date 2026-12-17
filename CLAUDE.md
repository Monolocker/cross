# Cross

## Frontend design rules

All frontend visual and UX work follows [DESIGN.md](DESIGN.md) (tokens, type scale, layout, components, do's and don'ts) and the product truth in [PRODUCT.md](PRODUCT.md). Read both before touching `frontend/`. The short version:

- Change only the presentational layer (components, styles, layout, routing shell). Do not change behavior in `frontend/src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`; a new derived value goes in a small pure function next to the component, or ask first.
- Never weaken trading safeguards (max order value, price band, agent-key expiry, testnet/mainnet indicator). The agent key stays in sessionStorage; private keys never go to the backend.
- Prices in cents; a price is "implied probability", never "probability" or "chance". Times are UTC first, local second.
- Use only the design tokens (Tailwind's defaults are removed in `frontend/src/styles/tailwind.css`). One system UI face for words and numbers; numbers keep `font-mono tabular-nums` (the same face) for tabular figures.
- Styling is Tailwind CSS v4 + shadcn/ui restyled with our tokens. Define tokens in `frontend/src/styles/tailwind.css`, the only app stylesheet. Preflight handles resets and `frontend/index.html` sets document defaults through utilities. Use `max-w-page` for the shared page width and `opacity-stale` with visible status text for stale data. The migration history is in [frontend/REDESIGN_AUDIT.md](frontend/REDESIGN_AUDIT.md).
- TypeScript strict, no `any`, no disabled lint or TS checks. `npm run build`, `npm run lint` and `npm test` (in `frontend/`) pass before every commit. Ask before adding a dependency.
- Visual checks run in fixture mode (`frontend/tests/fixture-mode/`): real backend responses from `frontend/tests/fixtures/`, a stubbed Hyperliquid socket and a frozen clock, so screenshots repeat. Baselines are in `frontend/tests/screenshots/baseline/`.
