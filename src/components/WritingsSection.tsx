import { writings } from "@/presets/writings";
import FadeInOnScroll from "./FadeInOnScroll";
import NoisyIcon from "./NoisyIcon";
import { ArrowIcon } from "@/components/ui/arrow-icon";

const WritingsSection = () => {
  const sortedWritings = [...writings].sort((a, b) => b.id - a.id);

  return (
    <section className="px-4 pb-16 bg-white">
      <div className="max-w-full sm:max-w-[95%] lg:max-w-[66.67%] mx-auto">
        <FadeInOnScroll>
          <div className="flex items-center justify-center gap-2 mb-5">
            <NoisyIcon
              src="/icons/writings.svg"
              alt="Writings icon"
              size={24}
              className="w-10 h-10"
            />
            <h2 className="text-2xl font-bold">Writings</h2>
          </div>
        </FadeInOnScroll>
        <FadeInOnScroll delay={100}>
          {/* Top rule: a 4px bar over a 1px line, 3px apart (h-2 = 8px border box). */}
          <div aria-hidden className="h-2 border-t-4 border-b border-black" />
          <ul className="border-b border-black divide-y divide-black">
            {sortedWritings.map((writing) => (
              <li
                key={writing.id}
                className="flex flex-col items-start gap-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
              >
                <h3 className="text-2xl md:text-2xl font-semibold text-black">
                  {writing.title}
                </h3>
                {/* Plain :hover variant on purpose, same as ProjectCard: Tailwind's hover: skips touch devices. */}
                <a
                  href={writing.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="arrow-link sm:shrink-0 whitespace-nowrap font-roboto-mono font-normal text-xs sm:text-sm uppercase tracking-[0.2em] text-black pb-1 border-b-2 border-dotted border-black [&:hover]:border-solid focus-visible:border-solid outline-none"
                >
                  {writing.label} <ArrowIcon />
                </a>
              </li>
            ))}
          </ul>
        </FadeInOnScroll>
      </div>
    </section>
  );
};

export default WritingsSection;
