# The Midnight Study

Portfolio of Abhishek Kushwah: a lamp-lit night study you scroll through, with Mero the cat as your guide.

Work in progress. Planning docs:
- [PORTFOLIO_BRIEF.md](PORTFOLIO_BRIEF.md): what the site is
- [DESIGN.md](DESIGN.md): the design spec (colours, type, components, motion)
- [PLAN.md](PLAN.md): how it gets built, milestone by milestone

## Develop

Needs Node 22 and pnpm (version pinned in `package.json`).

```bash
pnpm install
pnpm dev          # http://localhost:3000  (/quick = plain quick view)
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
pnpm test         # Vitest: chess rules + content validation
pnpm build        # production build; fails if content in content/ is invalid
pnpm format       # Prettier
```

Content lives in `content/` (projects and About chapters as MDX, `skills.ts`, `site.ts`)
and is validated with zod at build time (`lib/content`). Chess rules are in `lib/chess`.
