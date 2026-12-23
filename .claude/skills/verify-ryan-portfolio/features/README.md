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

## Proof and skip reporting

- A proof is the drive output (`RESULT PASS`) plus the artifacts in `.verify/runs/<run-id>/` and a check that `observed` in the report contains the specific changed content.
- A hover or click proof records the state after the action (video playing, new-tab URL), not just the static page.
- If a journey cannot run (doctor fails, compile error), report the command and the error. Do not report the section as verified.

## Features

- [Hero](./hero.md): name, tagline and social links.
- [Experience](./experience.md): the work history list with logos, dates and types.
- [Projects](./projects.md): project cards with images, tags, hover video and Explore/GitHub links.
- [Footer](./footer.md): contact mailto, credit line and version link to the repo.
- [Margin clock](./clock.md): today's date and live local time set vertically in the side margins (`lg` and up).
