# Footer

Below a divider: a `CONTACT ME` mailto link, a `DESIGNED AND BUILT BY <NAME>` credit, and a `VERSION <n>` link to the site's repo. Each fades in on scroll.

## Sub-features

- `footer-contact`: `CONTACT ME ✉` links to `mailto:<personalInfo.email>`.
- `footer-credit`: the credit sits centered in the row on desktop (`md` and up) and on its own line above on mobile. Exactly one copy is visible.
- `footer-version`: `VERSION <personalInfo.version>` plus the shared `ArrowIcon` opens `personalInfo.repoUrl` in a new tab. On hover only the text is underlined (the SVG arrow can't be), and the arrow always points up-right (`ArrowIcon upRight`, no `arrow-link` class, so it never turns).
- `footer-fade`: each block fades in on scroll, staggered 200ms.

## How to get to it (user POV)

- Scroll to the bottom of `/` (the `End` key).

## Driving it with verify

Preconditions:

- Doctor OK.

- **Scroll to bottom.** Run `$V drive footer`. It presses `End` and waits for the fades.
- **Contact.** Passes `CONTACT ME visible -> mailto:<email>`. Do not click it: it would open the OS mail client.
- **Credit.** Passes `exactly one credit line visible at <viewport>`. Run with `--viewport mobile` as well to cover both placements.
- **Version.** Passes `"VERSION <n>" visible -> <repoUrl> (new tab)` and `clicking version opens <repoUrl>`. After bumping `personalInfo.version`, check `observed.versionText`.
- **Fade.** Passes `every displayed footer block faded in on scroll`.
- **Proof.** `footer-<viewport>-footer.png`, `.aria.yml`, `-report.json`.

## Gotchas

- Both credit elements are in the DOM. One is hidden with CSS per breakpoint, so count only visible ones.
- On short pages the footer may already be in view on load. The fade still runs; the check reads its final state.
