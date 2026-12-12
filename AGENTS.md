# supacat

This file is the only agent handbook for this repository. `CLAUDE.md` just forwards here (`@AGENTS.md`) — do not copy rules into it.

## Git & workflow

- Never commit to `main`. Never push `main`. Branch first. Name the branch `<type>/<slug>` from the Conventional Commit types in the next bullet, push it, and open the PR (see the pull-request bullet). Keep commits scoped and don't rewrite published history unless explicitly asked.
- Commit messages are single-line Conventional Commits: `type(scope): summary` — imperative mood, lowercase, no trailing period, ≤72 chars, no body, no footer. No hooks enforce this — keep to it. Types: feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert. Recommended scopes: content, ui, seo, theme, a11y.
- Once the branch is pushed, open the PR with `gh pr create --base main`: title it like a commit line (`type(scope): summary`), keep the body short (what changed, why, how it was verified), assign it to `joulse` (`--assignee joulse`), and add exactly one label — the Conventional Commit type from the title (`--label feat|fix|chore|refactor|docs|test|style|perf|build|ci|revert`; run `gh label create <type>` first if it is missing; don't use the GitHub defaults `bug`/`enhancement`/`documentation`). Do not request reviewers: `joulse` is the only collaborator and the author, and GitHub rejects the author as a reviewer — request any other collaborator added later.
- PRs land by squash merge only — merge commits and rebase merges are disabled on GitHub. The squash commit takes the PR title as its subject and the PR body as its message, so title and body are what `main` records. Open the PR ready for review, never as a draft; `joulse` merges, and the head branch is deleted on merge.
- After a session that pushed commits, run `bun run changelog` — it folds the new Conventional Commits into `CHANGELOG.md` and mirrors them to the Obsidian project note — then commit the result as `docs: update changelog`.
- Run the checks in [Checks](#checks) before pushing.

## Checks

- Every Supacat project has the same four check scripts: `fmt` (format check), `lint` (the linter, then this repo's small gates), `check` (types for every workspace, framework typegen first) and `build`. Run them with the repo's package manager: `bun run <name>` or `pnpm <name>`.
- CI is `.github/workflows/checks.yml` ("Checks"). On every pull request and push to `main`, one job runs three steps, Format, Lint and Types, each calling one of those scripts. CI does not run `build`.
- Before pushing, run `fmt`, `lint` and `check`. There is no full local check and there are no tests.
- The pre-commit hook formats and lints the staged files only. There is no pre-push hook.
- Fonts come from Google Fonts at build time, declared in code; never commit font files or link Google at runtime. Exceptions until each product's migration: the fonts the OG images load (committed files or a Google request) and the `geist` package.
- A code, config or workflow comment explains the code in a few words, or is left out. Never quote the owner, cite a decision, a date or a report in a comment.

## Playbook

Follow the Colette playbook strictly. Agents running on GitHub cannot read `~/.colette`, so the rules that bind this repo are written out here.

- Skills: `~/.colette/skills/colette-<name>/SKILL.md`. Use only these skills; every earlier playbook is retired.
- Keywords: a prompt from the owner that starts with a keyword and a colon runs that keyword's chain, and stops only where the chain stops. `ok colette:` runs colette-plan (skipped, with the reason, for a decided task), colette-deliver, colette-review and colette-verify. `ok colette team:` runs colette-plan, colette-split with a colette-delegate brief per unit, colette-review on the combined diff and colette-verify at the final head. `ok colette loop:` runs colette-rounds and needs a goal, a check and a budget. `ok colette all in:` runs `ok colette team:`, then `ok colette loop:` on each failing unit, at the BIG or RISKY review tier. The longest match wins. Without the colon, or anywhere but the very start of the owner's own prompt, a keyword is ordinary text. A keyword never widens permissions.
- Models and review tiers come from `~/.agents/model-routing.md`. SMALL (under 150 changed lines, no new dependency, nothing touching auth, sessions, payments, migrations, state machines, env or secrets): `@codex review` on the PR. BIG or RISKY (anything else, or an `ok colette all in:` job): `@codex review` and `@codex security review` on the final head. The reviews of record are these GitHub comments; no local Codex review runs. At any tier, add one Opus review when Codex wrote the code. The reviewer is always from another model family than the author: Codex reviews code a Claude model wrote. Name the tier in the PR body.
- Verified means checked: only colette-verify, run by a checker who did not build the change, at the full tip SHA, ends a job as done. The builder never certifies its own work; with no separate checker the verdict stays PENDING.
- A PR merges only with the owner's explicit OK for that PR and the full gate passed at its final SHA: (a) every review the tier requires has completed on that SHA, by another model family than the author (Codex for Claude-written code), with no waivers; (b) no P1 is open; (c) colette-verify gave VERIFIED, from a separate checker, with CI green. Its check that the changed flow runs in the real app applies when the change has a user-facing flow; for a docs-only or config-only change, that check goes in the not-run list with that reason. A posted request is not a completed review, and a new commit resets the gate. A draft is marked ready, and a PR is reported ready to merge, only after the gate passes. Merge with `gh pr merge <n> --squash --match-head-commit <full verified SHA>`, never with `--admin` or another bypass.
- CI is the Checks workflow ([Checks](#checks)). GitHub Free has no required checks, so whoever checks the gate reads that run on the final SHA: green means every step succeeded there.
- Add no tests of any kind for now, e2e and security included. CI runs format, lint and types only. There are no tests in this repo, and none are added. Where a Colette skill asks for e2e or security tests or scripts (colette-deliver, colette-qa, colette-verify), this rule wins.
- The tests rule above overrides every test-writing step in the Colette skills (colette-qa, colette-debug, colette-deliver): red proofs and controls are scratch scripts or recordings kept outside the repo, never committed.

## Scope

- supacat.io is a static marketing site: no database, no auth, no email, no env vars, no secrets — by permanent decision, not as a gap. Don't add service integrations (newsletter or contact capture included) without an explicit ask.

## Code comments

- Comments explain what and why, in present tense, describing the code as it is now. Never reference the development process — no "migration", "PR", "legacy"/"new", "we", or "for now". A comment that becomes false once the change is no longer recent is wrong — rewrite it.

## Unslop

- Smallest diff that still behaves the same
- No new helpers, layers, or "just in case" branches
- Comments only when they explain a non-obvious why
- Ads, billing, consent, streak rules are product law — do not "clean" them into something nicer
