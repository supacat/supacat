# Supacat

[supacat.io](https://supacat.io) — the marketing site for Supacat, a startup studio. A single page introducing the studio and linking out to its projects (My Studios, Neeed Directory, Lock In, Shortcutly, Sunday Club, Get What You Want, Papercuts, What Should I Install), merch, and contact.

## Static by design

The site is fully static by permanent decision — no database, no auth, no email, no environment variables, no secrets. This is not a gap to fill: service integrations (including newsletter or contact capture) are out of scope unless explicitly requested.

## Stack

- [Astro](https://astro.build) 7, built to static HTML
- [Tailwind CSS](https://tailwindcss.com) 4 for styling
- [vgpu](https://vgpu.sh) for the particles on the home page (`src/stage`). Browsers without WebGPU, and visitors who prefer reduced motion, get a still image drawn on a 2D canvas
- Light/dark mode from a small inline script, [Inter](https://rsms.me/inter/), downloaded from Google Fonts at build by Astro's fonts API (`astro.config.mjs`)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) static assets for hosting (`wrangler.jsonc`, headers in `public/_headers`)
- `vercel.json` builds the same site on Vercel while Vercel still serves the domain. Delete it when the Vercel project is retired.
- [Bun](https://bun.sh) as package manager and script runner (`bun@1.3.11`)
- [Vite+](https://viteplus.dev) for linting and formatting (`vite.config.ts`), and for the Vite that Astro runs on (`overrides` in `package.json`; raise it together with `vite-plus`)

## Development

```sh
bun install
bun run dev
```

Then open <http://localhost:4321>.

### Commands

| Command              | Description                                  |
| -------------------- | -------------------------------------------- |
| `bun run dev`        | Start the development server                 |
| `bun run build`      | Build the static site into `dist/`           |
| `bun run preview`    | Serve `dist/` on the local Workers runtime   |
| `bun run lint`       | Lint with Vite+ (`lint:fix` to autofix)      |
| `bun run fmt`        | Check formatting with Vite+ (`format:fix` to write) |
| `bun run check`      | Type-check with `astro check`                |
| `bun run changelog`  | Fold new commits into `CHANGELOG.md`         |
| `bun run clean`      | Remove build artifacts and `node_modules`    |

Run `bun run fmt`, `bun run lint` and `bun run check` before pushing.

## Structure

- `src/pages` — the home page, the 404 page, sitemap and manifest
- `src/layouts` — the page shell with all head tags and the theme bootstrap
- `src/components` — header, footer, theme toggle, the browser window that previews a project
- `src/stage` — the particle wordmark: letter sampling, simulation and drawing shaders, and the link between the project list and the stage
- `src/lib/projects.ts` — the project list; each project needs a 1280×800 screenshot in `src/assets/previews`
- `src/styles` — global Tailwind styles
- `src/lib` — `cn()` for class names (shadcn, `components.json`)
- `public` — icons, share cards, `robots.txt` and `_headers`
- `scripts` — changelog generator

## Conventions

Commits are single-line [Conventional Commits](https://www.conventionalcommits.org) (`type(scope): summary`). A `pre-commit` hook (`hk.pkl`, installed by `bun install` when [hk](https://hk.jdx.dev) is present: `brew install hk`) formats and lints the staged files; the other conventions live in [AGENTS.md](AGENTS.md).
