# ryan-portfolio verification map

This is the maintained list of what a visitor can do on the portfolio and how to prove each one works. Read this index, then the matching feature file.

## Baseline preconditions

- `$V launch` succeeded and `$V doctor` prints `doctor: OK` (`V=.claude/skills/verify-ryan-portfolio/scripts/verify`).
- The page is `http://127.0.0.1:3100/`; there is no state to seed or reset. Content is whatever `src/presets/*.ts` holds in the working tree.
- Never drive an instance this harness did not start.

## Driving conventions

- Prefer roles and accessible names: `heading "Experience"`, `link /^Visit /`, `img "<company> logo"`, `link /^Explore/`.
- Wait for animations to settle (the page-load cascade ends ~1.4s; cards fade in when scrolled into view). Do not assert mid-transition.
- Check both `desktop` and `mobile` for any layout or CSS change.

- Outbound text links (Explore, GitHub, Writings) carry the class `arrow-link` and end in `ArrowIcon` (`src/components/ui/arrow-icon.tsx`): a square SVG arrow that rests pointing right and turns to up-right on hover or keyboard focus (rule in `globals.css`). Never use a text arrow (`→`, `↗`). The `snapshot` journey checks every one: icon present, square, resting right, turning -45° on hover with an animated turn both ways, and not turning when only the project card around it is hovered. The footer version link is the exception: `ArrowIcon upRight`, always up-right, never turning, also checked by `snapshot`.

## Proof and skip reporting

- A proof is the drive output (`RESULT PASS`) plus the artifacts in `.verify/runs/<run-id>/` and a check that `observed` in the report contains the specific changed content.
- A hover or click proof records the state after the action (video playing, new-tab URL), not just the static page.
- If a journey cannot run (doctor fails, compile error), report the command and the error. Do not report the section as verified.

## Features

- [Hero](./hero.md): name, tagline and social links.
- [Experience](./experience.md): the work history list with logos, dates and types.
- [Projects](./projects.md): project cards with images, tags, hover video and Explore/GitHub links.
- [Writings](./writings.md): publication rows, each one link with a serif title and a dotted-underlined venue label.
- [Footer](./footer.md): contact mailto, credit line and version link to the repo.
- [Margin clock](./clock.md): today's date and live local time set vertically in the side margins (`lg` and up).
