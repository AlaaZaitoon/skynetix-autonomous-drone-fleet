# SkyNetix Mission Control (`mission-control/`)

Interactive **Next.js 16 + React 19 + Tailwind CSS v4** visual workspace for exploring all **4 Cases and 15 Tasks** of the SkyNetix Autonomous Drone Fleet project.

## Highlights

- **Airspace Fleet Map (`/`):** Interactive daylight radar hub linking directly to every sector and task.
- **15 Interactive Task Arenas (`/sector/[caseId]/[taskId]`):** Live step-by-step execution trace synced with highlighted algorithm code, custom input capsules, preset chips, playback speed controls, and side-by-side **VS Race Mode**.
- **Embedded Report Viewer (`/report`):** Displays the synchronized `SkyNetix_Technical_Report.html` inside the app with direct **Download PDF**, **Open Full Tab**, and **Print / Save PDF** controls.
- **Deterministic TypeScript Trace Engines (`src/engine/`):** Reproduces exact operation counts matching the pure-Python grading suite (`submission/`) and empirical data (`public/data/benchmarks.json`).

## Scripts

```bash
npm install
npm run dev        # Start local development server (default http://localhost:3000)
npm run lint       # Run ESLint
npm run build      # Type-check and generate production build
npx tsx --test src/engine/case1/__tests__/case1.test.ts src/engine/case2/__tests__/case2.test.ts src/engine/case3/__tests__/case3.test.ts src/engine/case4/__tests__/case4.test.ts
```
