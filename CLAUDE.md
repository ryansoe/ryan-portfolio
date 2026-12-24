# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run Next.js linter
npm run start    # Run production server
```

## Architecture

Single-page Next.js 15 / React 19 / TypeScript portfolio. All content lives on one page (`src/app/page.tsx`) composed of five section components.

### Content Data

All editable content is in `src/presets/`:
- `personal.ts` — name, description, email, social links, version
- `work.ts` — `Work[]` and `Project[]` arrays, plus their TypeScript interfaces
- `writings.ts` — `Writing[]` (publications now, blog posts later) and its interface; each entry is a title, an outbound url and the right-side link label

To add/edit projects, work experience or writings, update these arrays — no component changes needed.

### Component Patterns

- **Client components** (`"use client"`) — anything with animations, state, or IntersectionObserver
- **Animation wrappers** — `FadeInOnLoad` (page-load fade), `FadeInOnScroll` (scroll-triggered via IntersectionObserver; `startAfter` delays observing, used by project cards to wait out the load cascade). Stagger delays are passed as props.
- **Section layout** — each section component (Hero, Work, Project, Writings, Footer) is self-contained with its own layout and data import
- **Outbound link arrows** — use `ArrowIcon` (`src/components/ui/arrow-icon.tsx`), never a text arrow. Put `arrow-link` on the link to get the hover turn (right → up-right, rule in `globals.css`); `ArrowIcon upRight` is a fixed up-right arrow with no turn (footer version)
- Path alias `@/*` maps to `src/*`

### Styling

- Tailwind CSS v4 (PostCSS plugin, no `tailwind.config.js`)
- Custom keyframe animations defined in `src/app/globals.css` (`fadeInUp`, `popOut`, `scroll-fade-animate`)
- Custom Recoleta serif font loaded via `@font-face` in globals.css; Roboto Mono loaded via `next/font` in layout
- Responsive with mobile-first breakpoints; content constrained to ~66% width on large screens
