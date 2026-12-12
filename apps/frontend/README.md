# MernBooking frontend

React, TypeScript, Vite, Tailwind CSS, and Redux Toolkit power the guest, host,
and administrator interface. This is one workspace in the
[MernBooking monorepo](../../README.md); install dependencies and run commands
from the repository root.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The development command starts the API as well.
For a complete Docker preview with demo data, see the
[deployment guide](../../deploy/README.md#optional-demo-data).

| Path | Purpose |
| --- | --- |
| `src/pages` | Search, hotel, booking, account, host, and admin screens |
| `src/components` | Shared controls and hotel photo gallery |
| `src/store/api.ts` | API requests and cache invalidation |
| `src/index.css` | Theme colors and global styles |
| `src/App.tsx` | Routes and access guards |

Run `npm run typecheck` and `npm run lint` at the repository root before
committing frontend changes. `npm run build` creates the production site that
the Express app serves. Payments in this app are simulated; no card information
is collected.

The [product guide](../../docs/PRODUCT_GUIDE.md) describes the user journeys
and booking rules. The [root README](../../README.md) includes screenshots.
