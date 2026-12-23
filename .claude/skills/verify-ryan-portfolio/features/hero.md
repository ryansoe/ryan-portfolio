# Hero

The top of the page shows the owner's name, a one-line tagline and a row of social links that open in a new tab. Hovering the name slides the owner's email out to its right, written as `user [at] domain (dot) tld`. Clicking the email copies the real address.

## Sub-features

- `hero-identity`: the name renders as the only `h1`, and the tagline renders under it.
- `hero-email-reveal`: from `sm` up, hovering the name fades `personalInfo.email` in to the right of it, sliding 16px from the left over 300ms ease-out and baseline-aligned with the name. The name stays put. The email is obfuscated with `[at]` and `(dot)` and set in Roboto Mono italic, weight 500, gray. Below `sm` there is no room beside the name, so a tap swaps the name for the email in place. Nothing below moves.
- `hero-email-copy`: the email is a `button` named `Copy email address`. Clicking it (or Enter/Space when focused) writes the unobfuscated `personalInfo.email` to the clipboard, and the label crossfades to `copied!`, holds 0.9s, then fades back to the email over 0.3s. Tab reaches the button and reveals it, with an underline as the focus mark.
- `hero-links`: one link per entry in `personalInfo.links`, each opening its URL in a new tab.
- `hero-load-fade`: name, tagline and links fade in on load, 150ms apart.

## How to get to it (user POV)

- Open `/`. The hero is the first thing on screen at every viewport.
- On mobile the links stack and center; from `sm` up they sit in one row.
- Hover the name to see the email beside it, then click it to copy. On a phone, tap the name to see the email, tap the email to copy, and tap elsewhere to restore the name.

## Driving it with verify

Preconditions:

- Doctor OK.

- **Read identity.** Run `$V drive hero`. Passes `hero h1 renders a name` and `tagline visible` with the rendered text quoted.
- **Check links.** Same run: one `social link "<name>" visible, https, opens new tab with noopener` per link, plus a count. Compare `observed.links` with `personalInfo.links` (commented-out entries must not render).
- **Email reveal.** Same run, desktop: passes `email hidden and not clickable before hover`, `email slides in from the left (translate-x <n>px at 100ms)`, `hover shows obfuscated email: "ryansoe26 [at] gmail (dot) com"`, `email is italic, weight 500, "Roboto Mono"...`, `a real Roboto Mono italic face is loaded`, `name opacity 1 on hover (stays)`, `tagline does not move`, `email starts right of the name`, `email fits the 1440px viewport on one line` and `at 640px the email sits right of the name on one line`. Mobile: the reveal is a tap, and it passes `name opacity 0 on tap (swapped out)`, `email sits where the name was` and `email fits the 390px viewport on one line`. Both check that `revealing by <how> does not copy`.
- **Copy.** Same run: grants clipboard permissions, then passes `clicking the email copies "ryansoe26@gmail.com"` (`tapping` on mobile), `label reads "copied!"` `email fades back in, not a cut` and `label is back to the email ~1.45s after copying`. Desktop adds `Tab focuses the email button`, `Tab focus reveals the email beside the name`, `keyboard focus underlines the email` and `Enter on the focused button copies`. Look at `hero-desktop-hero-name-hover.png`, `hero-desktop-hero-name-copied.png`, `hero-desktop-hero-name-focus.png`, `hero-desktop-hero-name-hover-640.png` and `hero-mobile-hero-name-tap.png`.
- **Follow a link.** Same run: clicks the first link and passes `clicking "<name>" opens <url>` (the URL the new tab tried to open; the request is blocked offline).
- **Mobile layout.** Run `$V drive hero --viewport mobile` and look at `hero-mobile-hero.png`: the links are stacked and centered.
- **Proof.** `hero-<viewport>-hero.png`, `hero-desktop-hero-name-{hover,copied,focus,hover-640}.png`, `hero-mobile-hero-name-tap.png`, `hero-<viewport>-hero.aria.yml`, `hero-<viewport>-report.json`.

## Gotchas

- Link handles are `aria-label="Visit <name>"`. The visible text is the bare name, uppercased with CSS.
- Only the first link is clicked. To prove a newly added link opens, change the journey or check its `href` in `observed.links`.
- The email checks pin `ryansoe26@gmail.com` and its obfuscated form. Change `EMAIL` and `SHOWN` in `drive.mjs` if `personalInfo.email` changes.
- Tailwind v4 applies `hover:` only on hover-capable pointers, so a touch hover does nothing. Mobile reveals through focus: the name's wrapper has `tabIndex={-1}`, so a tap focuses it without adding a Tab stop.
- While hidden, the button is `pointer-events-none`, so hovering where the email would appear is not a hover. Its left padding meets the name's right edge, so the pointer can move from the name onto the email without leaving the hover group.
- Clicking the name on desktop focuses the wrapper, which keeps the email shown until focus moves elsewhere.
- Clipboard reads need `clipboard-read` permission and a secure origin. `127.0.0.1` and `localhost` count.
- The tab title (`metadata` in `layout.tsx`) is not checked by any journey.
- After a mouse click the button keeps focus, but only keyboard focus (`:focus-visible`) keeps the email shown on desktop, so moving the mouse away still hides it. The journey checks this without blurring first; do not add a blur there, it would hide the bug.
