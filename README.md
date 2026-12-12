# Supacat

[supacat.io](https://supacat.io) — the marketing site for Supacat, a startup studio. A single page introducing the studio and linking out to its projects (MyStudios, Neeed Directory, Lock In, Shortcutly, Sunday Club, Get What You Want, Papercuts, What Should I Install), merch, and contact.

## Static by design

The site is fully static by permanent decision — no database, no auth, no email, no environment variables, no secrets. This is not a gap to fill: service integrations (including newsletter or contact capture) are out of scope unless explicitly requested.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router) with [React](https://react.dev) 19
- [Tailwind CSS](https://tailwindcss.com) 4 for styling, [Motion](https://motion.dev) for animation
- [next-themes](https://github.com/pacocoursey/next-themes) for light/dark mode, [Geist](https://vercel.com/font) fonts, [Lucide](https://lucide.dev) icons
- [Bun](https://bun.sh) as package manager and script runner (`bun@1.3.11`)
- [Oxlint](https://oxc.rs) (`.oxlintrc.json`) and [Oxfmt](https://oxc.rs) (`.oxfmtrc.json`) for linting and formatting

## Development

```sh
bun install
bun run dev
```

Then open <http://localhost:3000>.

### Commands

| Command              | Description                                  |
| -------------------- | -------------------------------------------- |
| `bun run dev`        | Start the development server                 |
| `bun run build`      | Build for production                         |
| `bun run start`      | Serve the production build                   |
| `bun run lint`       | Lint with Oxlint (`lint:fix` to autofix)     |
| `bun run fmt`        | Check formatting with Oxfmt (`format:fix` to write) |
| `bun run check`      | Type-check with TypeScript                   |
| `bun run changelog`  | Fold new commits into `CHANGELOG.md`         |
| `bun run clean`      | Remove build artifacts and `node_modules`    |

Run `bun run fmt`, `bun run lint` and `bun run check` before pushing.

## Structure

- `src/app` — App Router pages, metadata, sitemap, robots, manifest
- `src/components` — header, footer, sections, link rows, reveal animation, theme toggle
- `src/styles` — global Tailwind styles
- `scripts` — changelog generator

## Conventions

Commits are single-line [Conventional Commits](https://www.conventionalcommits.org) (`type(scope): summary`). A `pre-commit` hook (`hk.pkl`, installed by `bun install` when [hk](https://hk.jdx.dev) is present: `brew install hk`) formats and lints the staged files; the other conventions live in [AGENTS.md](AGENTS.md).
