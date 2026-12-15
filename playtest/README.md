# Headless playtest scripts

Drive the built game (`npm run build && npm run preview -- --port 4173`) in headless Chromium with software WebGL and take screenshots. These are exploratory, not CI tests: they print what they see and save PNGs to `playtest/screenshots/` (or `$PLAYTEST_OUT`).

    node playtest/s27.mjs      # run from the repo root

Set `PW_CHROMIUM_PATH` if Playwright's Chromium isn't installed. Software GL runs at 5 to 12 fps, so timings are generous. Some scripts need the debug hooks from PR 297 (`__glpPort.place`, `ship`, `ground`, `depthAt`).

`REPORT.md` is the findings from the first playtest pass.
