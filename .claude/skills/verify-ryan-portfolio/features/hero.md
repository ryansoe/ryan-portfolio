# Hero

The top of the page shows the owner's name, a one-line tagline and a row of social links that open in a new tab.

## Sub-features

- `hero-identity`: the name renders as the only `h1`, and the tagline renders under it.
- `hero-links`: one link per entry in `personalInfo.links`, each opening its URL in a new tab.
- `hero-load-fade`: name, tagline and links fade in on load, 150ms apart.

## How to get to it (user POV)

- Open `/`. The hero is the first thing on screen at every viewport.
- On mobile the links stack and center; from `sm` up they sit in one row.

## Driving it with verify

Preconditions:

- Doctor OK.

- **Read identity.** Run `$V drive hero`. Passes `hero h1 renders a name` and `tagline visible` with the rendered text quoted.
- **Check links.** Same run: one `social link "<name>" visible, https, opens new tab with noopener` per link, plus a count. Compare `observed.links` with `personalInfo.links` (commented-out entries must not render).
- **Follow a link.** Same run: clicks the first link and passes `clicking "<name>" opens <url>` (the URL the new tab tried to open; the request is blocked offline).
- **Mobile layout.** Run `$V drive hero --viewport mobile` and look at `hero-mobile-hero.png`: the links are stacked and centered.
- **Proof.** `hero-<viewport>-hero.png`, `hero-<viewport>-hero.aria.yml`, `hero-<viewport>-report.json`.

## Gotchas

- Link handles are `aria-label="Visit <name>"`. The visible text is the bare name, uppercased with CSS.
- Only the first link is clicked. To prove a newly added link opens, change the journey or check its `href` in `observed.links`.
- The tab title (`metadata` in `layout.tsx`) is not checked by any journey.
