"use client";

import { useEffect, useState } from "react";

const dateFormat = new Intl.DateTimeFormat("en-US", { day: "2-digit", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });

const parts = (format: Intl.DateTimeFormat, date: Date) =>
  Object.fromEntries(format.formatToParts(date).map((p) => [p.type, p.value]));

const label =
  "fixed top-1/2 -translate-y-1/2 hidden lg:block pointer-events-none page-load-animate " +
  "[writing-mode:vertical-rl] font-recoleta font-normal italic text-black leading-none whitespace-nowrap text-[clamp(2rem,4.2vw,4.75rem)]";

// Recoleta has no tabular figures, so each digit gets a fixed slot; otherwise the
// centered label's ends shift every second. 0.62em fits all digits but "0" (0.66em).
const fixedDigits = (text: string) =>
  [...text].map((c, i) =>
    /\d/.test(c) ? (
      <span key={i} className="inline-block text-center [inline-size:0.62em]">
        {c}
      </span>
    ) : (
      c
    )
  );

export default function MarginClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // Re-arm on each second boundary so the seconds flip on time, not up to 1s late.
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      id = setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    tick();
    return () => clearTimeout(id);
  }, []);

  if (!now) return null;

  const d = parts(dateFormat, now);
  const t = parts(timeFormat, now);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const hour24 = String(now.getHours()).padStart(2, "0");

  return (
    <>
      <time dateTime={`${d.year}-${month}-${d.day}`} className={`${label} left-[5.5vw] -translate-x-1/2 rotate-180`}>
        {`${d.day} ${d.month.toUpperCase()} ${d.year}`}
      </time>
      <time dateTime={`${hour24}:${t.minute}:${t.second}`} className={`${label} right-[5.5vw] translate-x-1/2`}>
        {fixedDigits(`${t.hour}:${t.minute}:${t.second} ${t.dayPeriod}`)}
      </time>
    </>
  );
}
