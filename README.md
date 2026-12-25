# Kriston website

Export website for Krishna Industries, an aluminium piston maker in India. Next.js 15, React 19 and three.js.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
```

| Where | What |
| --- | --- |
| `src/data/site.ts` | Company name, contact details, capacity |
| `src/data/pistons.ts` | The piston range |
| `scripts/piston-specs.mjs` | Dimensions of each 3D piston, in mm |
| `src/lib/piston3d.ts` | 3D viewer: metal finish, cut-away, drag |
| `src/lib/lineup3d.ts` | The row of regular pistons on the home page |
| `src/app/globals.css` | Colours (at the top of the file) and layout |
| `src/app/admin/` | Client panel for enquiries and orders |
| `backend/` | NestJS API and Postgres for the panel |
| `src/components/Making.tsx` | The "metal to finished piston" scroll scene |

`npm run models` rebuilds the 3D files (Node 22 or newer). `npm run stills` photographs them for the range page; it needs Chrome and the dev server running.

Day-to-day changes are explained in [HANDOVER_GUIDE.md](HANDOVER_GUIDE.md). The earlier MECFORGE site is kept under the git tag `mecforge-v1`.
