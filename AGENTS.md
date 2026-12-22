<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## AI Agent Team

Orchestrator and specialist specs live under `.agents/agents/`:
- `.agents/agents/orchestrator.md` — task decomposition, cross-boundary handoffs, 4 human approval gates (Discovery, Architecture, Implementation, Release)
- `.agents/agents/product-manager.md` — discovery, research, PRD alignment, Go/No-Go briefs before Architecture
- `.agents/agents/domain-engineer.md` — `src/lib/os/{types,stats,pdi-bridge,export,presets}.ts`, `src/lib/pdi-data.ts`, unit tests
- `.agents/agents/sync-security-engineer.md` — IndexedDB, outbox sync, Supabase migrations/RLS, OAuth callback, `public/sw.js`
- `.agents/agents/ui-pwa-engineer.md` — Next.js 16 routes/components, Base UI, tokens, 360px a11y, manifest/SEO
- `.agents/agents/qa-release-reviewer.md` — read-only `lint`/`tsc`/`test`/`build`, security/a11y audit, release report

Rules live in `.agents/rules/`. Approval and lint hooks live in `.agents/hooks.json`.
User retains final approval over product scope, architecture, implementation, and release.
