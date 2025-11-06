# `gcards`: Custom Greetings Cards

This file contains rules and information which are valuable for coding agents
and must be adhered to at all times.

## Rules

### General

- always use web search when using 3p libraries to get the current version of
  the APIs
- even if you know the API, double check using web search!
- always use `pnpm` as the package manager and use it for running all commands

### Testing

- run `pnpm typecheck` for checking and fixing types first
- run `pnpm test` for running tests

### Code Style

- use single named export at the bottom of files
- only export variables, functions etc which are used in other modules
- start all log messages with lowercase text
- avoid typecasting when possible; prefer type predicates and clearer typing
  strategies, using casts only as a last resort
- do not delete comments, unless you have completed a `TODO` or `FIXME`
- always try and be consistent with naming patterns which exist in the codebase,
  if a name no longer makes sense refactor and update it everywhere
- do not leave comments to specify what was removed
- do not add comments for obvious things, use comments to explain complex logic,
  architecture choices, business logic

### Commits & branches

- commit using the format: `feat(mcp): adds new endpoint to list bidders`
- possible options: **chore**, **feat**, **docs**, **refactor**, **fix**
- always add the project/package inside of parentheses, eg: `feat(mcp): ...`
- always run `pnpm format` before finishing your work
- name branches `feat/<ticket-or-topic>` (not `claude/...`), possible options:
  **chore/**, **feat/**, **docs/**, **refactor/**, **fix/**

### Frontend (/frontend)

- use NuxtUI where possible
- follow best practices around design tokens to help keep UI consitent
- keep templates simple by moving logic into the JavaScript layer
- separate template sections with clear comment headers to show what each
  section represents
- when working on layout, always trace the full path of layout to understand how
  various CSS and tailwind modifiers / utilities will affect each other
- handle errors on the boundary to allow components to remain simple with less
  conditionals and null checks

### Backend (/backend)

- keep it simple
