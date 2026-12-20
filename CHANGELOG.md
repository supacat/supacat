# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
entries are generated from Conventional Commit messages.

## [Unreleased]

### Added

- update projects
- **ui:** redesign homepage with updated layout and projects
- **ui:** lighten palette and open up section rhythm
- **ui:** drop the julienducrot.com link from connect
- **ui:** add shortcutly to projects
- **ui:** add sunday club and rewrite project descriptions
- **content:** add three projects to the list
- **ui:** present the projects on a webgpu particle stage
- **ui:** list projects in one column with a site preview
- **ui:** offer an ai audit and rename my studios

### Changed

- name the prettier config export
- format commitlint config
- reformat with oxfmt
- rebuild the site as static astro pages for cloudflare workers (#5)
- **ui:** set the site in inter

### Documentation

- rewrite claude.md with trusted-git fleet conventions
- scaffold keep-a-changelog changelog
- add readme
- replace claude.md with a root agents.md
- add the unslop rules to the agent handbook
- require branches and pull requests like sunday
- add squash-only merge rules to the agent handbook
- follow the Colette playbook; CI runs lint and types only (#8)
- **agents:** reviews of record run on the PR, not locally (#10)
- **changelog:** record the redesign
- **changelog:** record the pause fix

### Maintenance

- updated config
- migrate from Biome to ESLint + Prettier
- add husky, lint-staged, and commitlint
- widen lint-staged globs to mjs and cjs configs
- add changelog generator script
- reset history, start conventional commits
- replace eslint and prettier with oxlint and oxfmt on bun
- go hookless, drop husky, lint-staged, and commitlint
- drop dead eslint directives and stale tooling comments
- **seo:** replace the icons and og card with the brand pack (#3)
- the same checks in every project (#9)
- check every change and deploy the worker from main (#7)

### Fixed

- **content:** correct brand names and resync stale descriptions
- **seo:** say what supacat is in the title and description
- **seo:** say what supacat is in the title and description (#6)
- **ui:** reword the workflow offer
- **ui:** describe audits beyond automation
- **copy:** add a prompt above the contact links
- **stage:** freeze the particles while motion is paused
- **a11y:** mute inactive project titles instead of fading them

<!-- changelog:last-commit c3cf31707c07ed750244b68794c9930af937d619 -->
