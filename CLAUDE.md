# Great Lakes Pirate: notes for Claude

## Pull request titles must be Conventional Commits

Every PR title uses the [Conventional Commits](https://www.conventionalcommits.org/) form, `type(optional scope): summary`, for example `fix: stop the saloon tune restarting` or `feat(chart): show ETA inside a zone`.

The `version-bump` workflow reads the merged PR's title (repo history uses merge commits, so the commit subject is not the title) and bumps `package.json` on `main`:

- `fix`, `feat`, `perf` and breaking changes (`type!:` or a `BREAKING CHANGE:` line in the body) bump the **patch** while below 1.0. The version scheme is `0.<phase>.<patch>` ([plan 17 §7.1](plans/17-testing-performance-release.md)), so a phase (minor) bump is a manual release step.
- `docs`, `chore`, `test`, `ci`, `refactor`, `style`, `build` do not bump.

The `PR title` workflow fails a PR whose title doesn't match; retitle it and the check re-runs.

Do not edit `version` in `package.json` by hand for ordinary changes; the workflow does it.

## Before opening a PR

`npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` (the same checks as `.github/workflows/ci.yml`). Add a line under `[Unreleased]` in `CHANGELOG.md` for player-visible changes.

## Conventions

- Node 22 or later. Unit tests in `tests/*.test.ts` (Vitest), end-to-end tests in `e2e/*.spec.ts` (Playwright, using `data-testid`).
- Design docs live in `plans/` and are cited in code as "plan NN §x".
- The running version is shown on the main menu and at the foot of the settings menu (`__GAME_VERSION__`, from `package.json`).
