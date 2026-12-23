# Projects

A grid of project cards (one column on mobile, two from `sm`), newest (highest id) first. Each card has an image, title, tags, a markdown description, and optional Explore and GitHub links. Hovering a card lifts it, fades in a top-to-bottom gradient (pink, orange, amber, warm white, blue) and gives it a black 8px offset shadow, and a card with a video swaps the image for the looping preview.

## Sub-features

- `proj-cards`: one card per uncommented `projects` entry, sorted by `id` descending.
- `proj-scroll-in`: each card fades and slides in when 20% visible, staggered 50ms by index.
- `proj-touch-hover`: on a phone, tapping a card (not a link) puts the whole card in its hover state: background, lift and darker tags together.
- `proj-hover-video`: on desktop hover the video plays from 0 and the image fades out; on mouse leave the video pauses.
- `proj-hover-gradient`: on hover a `::before` layer behind the content fades in over 300ms with a vertical `linear-gradient(180deg, #ec4899, #f97316, #f59e0b, #fffbeb, #3b82f6)`, plus a black `8px 8px 0` shadow. The gradient sits on a layer because `background-image` cannot transition. It lives in `globals.css` under `.project-card-hover::before`.
- `proj-links`: `Explore` (`projectUrl`, also the image link) and `GitHub` (`githubUrl`), each shown only if set, opening in a new tab.
- `proj-markdown`: `desc` renders as markdown (bold and italic).

## How to get to it (user POV)

- Open `/` and scroll past Experience to the `Projects` heading.
- Hover a card (desktop) to see its color fill and preview video.

## Driving it with verify

Preconditions:

- Doctor OK. Every `imageUrl` and `videoUrl` exists under `public/`.

- **Scroll every card in.** Run `$V drive projects`. For each card, passes `"<title>" visible after scroll, image loaded, N tags`.
- **Hover gradient.** Same run, desktop only: for every card passes `"<title>" hover shows the top-to-bottom gradient (layer opacity 1)` (the `::before` computed `background-image` is a `linear-gradient` with no angle, i.e. 180deg), `"<title>" hover shadow is black 8px 8px` and `"<title>" gradient fades in (opacity <n> at 100ms)`. Look at `projects-desktop-cards12-card1-hover.png` and `projects-desktop-cards12-card2-hover.png`.
- **Hover preview.** Same run, desktop only: passes `"<title>" hover plays video, leave pauses it` for every card with a video. `projects-desktop-card1-hover.png` shows the first card mid-hover.
- **Links.** Same run: passes `"<title>" Explore link -> <url>` / `GitHub link -> <url>` for each link present. A card with neither (closed source) shows no link row.
- **Check content.** Compare `observed.cards` (titles, order, tags, links) against `projects` in `src/presets/work.ts`.
- **Mobile.** Run `$V drive projects --viewport mobile`. One column. Mouse hover is skipped. Instead the journey taps the first card's title and passes `tapping a card shows its hover background on touch`, `tapped card's tags change background on touch` and `tapped card lifts on touch`; see `projects-mobile-card1-tapped.png`.
- **Proof.** `projects-<viewport>-projects-full.png` (full page), `projects-<viewport>-projects.aria.yml`, `-report.json`.

## Gotchas

- Card fade-in uses a 0.4s transition plus the stagger delay. Asserting before it settles reads opacity < 1. The journey waits for computed opacity `1` and an identity transform.
- The IntersectionObserver starts 900ms after load, so cards already in view do not fade in before then.
- The video `src` is fetched eagerly. A missing video shows up as `hoverPlays: false`, not as a 404 the page shows.
- The hover rule sets `background-color`, not the `background` shorthand. It overrides the card's `bg-white` because unlayered CSS beats Tailwind's layered utilities.
- Markdown in `desc` is only checked visually (screenshot). Check bold and italic in the image.
- Card hover styles must use plain `:hover` (`[&:hover]:`, `group-[:hover]:`), not Tailwind's `hover:`/`group-hover:`, which only fire on hover-capable devices. The card background uses raw `:hover` in `globals.css`, which a tap triggers, so mixing the two leaves tapped cards half-hovered on phones.
- Taps stop setting `:hover` after the hero journey opens a link popup in the same page, which is why `all` gives each journey a fresh page.
