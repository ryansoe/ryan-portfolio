# Writings

Below Projects: a list of the owner's publications (blog posts later), newest (highest id) first, with a double rule on top (a 4px black bar over a 1px black line, 3px apart) and thin solid black lines between rows and at the bottom. Each row has the title on the left in bold Recoleta, styled like a project card title, and on the right a link reading the entry's `label` (e.g. `PUBLICATION` plus the shared `ArrowIcon`) in uppercase, widely tracked, regular-weight Roboto Mono over a dotted underline that turns solid on hover. Below `sm` the link stacks under the title.

## Sub-features

- `writings-rules`: the top rule is a decorative `div` (`h-2 border-t-4 border-b border-black`) just before the `ul`; the `ul` has `border-b border-black divide-y divide-black`.
- `writings-rows`: one row per entry in `writings` (`src/presets/writings.ts`, fields `id`, `title`, `url`, `label`), sorted by `id` descending.
- `writings-title`: an `h3` with the same classes and computed font as a project card title. No badge.
- `writings-link`: `<a target="_blank" rel="noopener noreferrer">` to `url`, text = `label` shown uppercase plus `ArrowIcon`, `font-roboto-mono font-normal tracking-[0.2em]`, with a 2px dotted bottom border that turns solid on `:hover` and keyboard `:focus-visible`.
- `writings-layout`: from `sm` up, the link sits at the container's right edge, vertically centered on the title, and never wraps. Below `sm` it stacks under the title.
- `writings-scroll-in`: the header, then the list 100ms later, fade in when scrolled into view.

## How to get to it (user POV)

- Open `/` and scroll past Projects to the `Writings` heading.
- Hover the link (desktop) to turn its dotted underline solid. Click or tap it to open the writing in a new tab.

## Driving it with verify

Preconditions:

- Doctor OK. Every `url` in `writings.ts` is `https://`.

- **Rules.** Run `$V drive writings`. Passes `top is a double rule: 4px bar, 3px gap, 1px line, all black` and `bottom and between-row lines are thin solid black`.
- **Link.** Same run. For each row passes `row <n> has one link reading "<LABEL>" (want "<LABEL>")` (expected text is the entry's `label` from the preset, uppercased) and `row <n> -> <url> (new tab, noopener noreferrer)`.
- **Type.** Same run: `title ... styled like a project title` (compared against the first project card on the live page), `no badge in the row`, `link in uppercase Roboto Mono, weight 400 (not bold)` and `link has a dotted underline at rest (2px dotted)`.
- **Desktop layout and hover.** Same run (desktop and laptop): `link right edge <x> at container right <x>` (within 2px), `link vertically centered on the title`, and `dotted underline turns solid on hover (2px solid)`. Look at `writings-desktop-writings.png` and `writings-desktop-writings-hover.png`.
- **Mobile layout.** Run `$V drive writings --viewport mobile`. Passes `link below the title on mobile, inside the viewport`. Mouse hover is skipped. Look at `writings-mobile-writings.png`.
- **Order.** Same run: `rows render in preset order, highest id first`. The journey reads each object's `id`, `title` and `label` out of `writings.ts` and compares them with the rendered titles.
- **Click.** Same run: `clicking the link opens <url>` (the URL the new tab tried to open; the run is offline).
- **Proof.** `writings-<viewport>-writings.png`, `writings-<viewport>-writings.aria.yml`, `-report.json`.

## Gotchas

- With one entry there are no between-row dividers, so that half of the rules check is vacuous. It was proven once with a temporary second entry.
- Tailwind v4 `divide-y` draws dividers as a bottom border on every row but the last, not a top border on later rows. Measure `border-bottom`.
- The order check parses `writings.ts` with a regex over object literals (`{ ... }` with no nested braces). A nested object or a computed `id` in an entry breaks it. Keep entries flat.
- The dotted line is a border, not `text-decoration`, so it runs unbroken under the SVG arrow too.
- Hover uses `[&:hover]:`, not `hover:`, so it also applies after a tap on touch devices (see `projects.md`).
