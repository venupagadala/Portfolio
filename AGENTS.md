# Instructions for coding agents

This repository follows the venu-ai-sdlc standards. Read them before changing anything:

- `.vsdlc/standards/coding.md`: how to write code here. Lean: the smallest change that meets the requirement.
- `.vsdlc/standards/testing.md`: what must be tested, including end-to-end tests for every user-facing flow.
- `.vsdlc/standards/pull-requests.md`: branches, commits, review and merge.

`.vsdlc/repo.json` describes this repository:

- `verify` is the one command that must pass before any merge. Run it; never bypass it.
- `mainBranch` is never committed to directly. Every change goes through a pull request.
- `autonomy` is the most you may do without asking: `L0` draft only, `L1` push and open pull requests, `L2` also merge.
- `attribution` says whether commits and pull requests carry an AI co-author line.

Do not edit `.vsdlc/standards/`; it is updated with `vsdlc sync`.

## About this project

<!-- Describe the project, how to run it, and anything an agent must know that the code does not show. -->

End-to-end tests (Playwright, Chromium) live in `e2e/` and run against the production build served under `/Portfolio/`. `npm run e2e` builds and runs them; `npm run e2e:run` runs them against an existing `build/`. They never reach the contact backend or api.github.com: `e2e/fixtures.ts` intercepts or refuses every outside request. Install the browser once with `npx playwright install chromium`.
