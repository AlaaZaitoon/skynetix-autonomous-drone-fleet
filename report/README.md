# SkyNetix Technical Report (`report/`)

This directory generates and validates the printable, offline **SkyNetix Technical Report** (HTML5 + PDF + vector SVGs), synchronized directly with `submission/output/benchmarks.json`.

## Contents

- `generate_report.py` — Builds `SkyNetix_Technical_Report.html`, syncs the web copy to `mission-control/public/report/`, and writes the brand banner `assets/skynetix_logo.svg`.
- `svg_charts.py` — Generates the 9 vector SVG empirical charts in `assets/`.
- `SkyNetix_Technical_Report.html` — Offline, self-contained printable report (no CDN/external dependencies).
- `SkyNetix_Technical_Report.pdf` — Pre-exported 18-page A4 PDF ready for submission.
- `test_report.py` — Verifies offline readiness, unique SVG element IDs, figure completeness, and verbatim numerical parity with `benchmarks.json`.

## 1. Updating Team Details or Content

Team member details are populated in `generate_report.py` inside `_render_cover_and_exec()` (`<!-- EDIT TEAM METADATA START -->` to `<!-- EDIT TEAM METADATA END -->`). After making edits, regenerate and validate:

```bash
python report/generate_report.py
python -m unittest report/test_report.py -v
```

## 2. Exporting to Print-Ready PDF (`Ctrl+P`)

To re-export `SkyNetix_Technical_Report.pdf` manually after updating `SkyNetix_Technical_Report.html`:

1. Open `SkyNetix_Technical_Report.html` in **Google Chrome** or **Microsoft Edge**.
2. Click **Print / Export PDF** (or press `Ctrl+P` / `Cmd+P`).
3. Choose **Save as PDF**, set **Paper size** to **A4**, **Margins** to **Default**, and enable **Background graphics**.
