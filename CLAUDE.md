# Cross

## Frontend design rules

All frontend visual and UX work follows [DESIGN.md](DESIGN.md) (tokens, type scale, layout, components, do's and don'ts) and the product truth in [PRODUCT.md](PRODUCT.md). Read both before touching `frontend/`. The short version:

- Change only the presentational layer (components, styles, layout, routing shell). Do not change behavior in `frontend/src/features/`, `src/api/`, `src/hooks/`, `src/types/` or `src/utils/`; a new derived value goes in a small pure function next to the component, or ask first.
- Never weaken trading safeguards (max order value, price band, agent-key expiry, testnet/mainnet indicator). The agent key stays in sessionStorage; private keys never go to the backend.
- Prices in cents; a price is "implied probability", never "probability" or "chance". Times are UTC first, local second.
- Use only the design tokens (Tailwind's defaults are removed in `frontend/src/styles/tailwind.css`). Numbers use JetBrains Mono with tabular figures.
- Styling is Tailwind CSS v4 + shadcn/ui restyled with our tokens. The legacy stylesheets (`src/index.css`, `src/styles/app.css`) are unlayered and win over Tailwind; a component that migrates drops its legacy classes, and no bare element rule (`button {…}`) goes in them, since it would beat every utility on that element. The migration plan is in [frontend/REDESIGN_AUDIT.md](frontend/REDESIGN_AUDIT.md).
- TypeScript strict, no `any`, no disabled lint or TS checks. `npm run build`, `npm run lint` and `npm test` (in `frontend/`) pass before every commit. Ask before adding a dependency.
- Visual checks run in fixture mode (`frontend/tests/fixture-mode/`): real backend responses from `frontend/tests/fixtures/`, a stubbed Hyperliquid socket and a frozen clock, so screenshots repeat. Baselines are in `frontend/tests/screenshots/baseline/`.
