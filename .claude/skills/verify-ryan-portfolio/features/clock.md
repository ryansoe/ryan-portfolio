# Margin clock

From `lg` (1024px) up, the left page margin shows today's date and the right margin shows the visitor's local time. Both are set vertically in large italic Recoleta Regular. The date reads bottom to top ("04 SEP 2026") and the time reads top to bottom ("07:11:40 AM"). Both are fixed and vertically centered in the viewport, and the time updates every second. Below `lg` there are no margins, so neither label renders.

## Sub-features

- `clock-date`: left label, `DD MON YYYY`, month uppercased, in a `<time dateTime="YYYY-MM-DD">`.
- `clock-time`: right label, `hh:mm AM` 12-hour with a leading zero, in a `<time dateTime="HH:MM">` (24-hour).
- `clock-live`: a 1s interval re-reads the clock, so the minute rolls over without a reload.
- `clock-margins`: each label sits centered in its side margin (8.333vw from the edge), clear of the content column and inside the viewport.
- `clock-ssr`: nothing renders on the server. The labels appear after mount with the `page-load-animate` fade.

## How to get to it (user POV)

- Open `/` at 1024px wide or more. The labels stay put while the page scrolls.
- On a phone or a narrow window they are absent.

## Driving it with verify

Preconditions:

- Doctor OK.

- **Read the labels.** Run `$V drive clock`. The journey installs Playwright's fake clock at `2026-09-04T07:11:30` (local zone) before loading, pauses it at `07:11:40`, then passes `left label reads "04 SEP 2026"`, `right label reads "07:11:40 AM"` and `both labels set vertically`.
- **Placement.** Same run: `date label in left margin`, `time label in right margin` (box edges against the hero content column) and `both labels vertically centered in the viewport`. It then scrolls the Writings section into view and passes `labels clear of the Writings column` (`clock-<viewport>-writings-viewport.png`).
- **Live update.** Same run: advances 1s and passes `right label after 1s reads "07:11:41 AM"` and `time label length steady as seconds tick`, then 60s more and passes `right label after 61s reads "07:12:41 AM"`.
- **Narrowest margin.** Run `$V drive clock --viewport laptop` (1024×768) for the same checks at the `lg` breakpoint.
- **Mobile.** Run `$V drive clock --viewport mobile`. Passes `date and time labels hidden on mobile`.
- **Proof.** `clock-<viewport>-viewport.png` and `clock-<viewport>-report.json` (`observed.date`, `observed.time`, `observed.timeAfterMinute`, `observed.boxes`).

## Gotchas

- The handles are the page's only two `<time>` elements, date first. A new `<time>` elsewhere on the page breaks the journey's `nth()` lookup.
- The fake clock uses the machine's time zone, and the browser does too, so the expected strings hold in any zone.
- The left label is rotated 180deg. Its bounding box is unchanged by the rotation, so the margin checks still hold.
- Above 1920px the page content stops growing (`max-w-[1920px]`) while the labels keep tracking 8.333vw, so they drift toward the screen edge. No journey covers that width.
