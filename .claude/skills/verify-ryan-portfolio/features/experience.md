# Experience

A bordered card titled Experience lists each job: company logo, company name, date and job type. The newest (highest id) is on top.

## Sub-features

- `exp-heading`: an `Experience` heading with the jittering work icon.
- `exp-rows`: one row per `work` entry, sorted by `id` descending, with logo, company, date and type.
- `exp-pop`: the card pops in at 600ms after load.

## How to get to it (user POV)

- Open `/` and scroll just below the hero. On desktop it is in view on load.

## Driving it with verify

Preconditions:

- Doctor OK. Every `work[].imageUrl` exists under `public/`.

- **Read the list.** Run `$V drive experience`. Passes `row N: <company> | <date> | <type> | logo loaded` for each row, top to bottom.
- **Check order and content.** Compare `observed.rows` in `experience-desktop-report.json` against `work` in `src/presets/work.ts`, sorted by `id` descending. An added job must appear with the expected date and type.
- **Mobile.** Run `$V drive experience --viewport mobile`. Logos shrink to 24px and the connecting gray line is hidden; check `experience-mobile-experience.png`.
- **Proof.** `experience-<viewport>-experience.png`, `.aria.yml`, `-report.json`.

## Gotchas

- `logo loaded` false means the image path is wrong or the file is missing in `public/work/`.
- Rows are not links. Nothing to click.
- The journey finds rows by their `h4`. A redesign that drops `h4` breaks the journey; update the journey, not the proof standard.
