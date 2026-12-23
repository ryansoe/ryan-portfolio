"use client";

import { personalInfo } from "@/presets/personal";
import { useEffect, useRef, useState } from "react";
import { AnimatedUnderline } from "@/components/ui/animated-underline";
import FadeInOnLoad from "@/components/FadeInOnLoad";

const obfuscatedEmail = personalInfo.email
  .replace("@", " [at] ")
  .replaceAll(".", " (dot) ");

const HeroSection = () => {
  const [activeLinkIndex, setActiveLinkIndex] = useState<number | null>(null);
  const activeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copied, setCopied] = useState(false);

  const copyEmail = () =>
    navigator.clipboard.writeText(personalInfo.email).then(() => setCopied(true));

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 900);
    return () => clearTimeout(t);
  }, [copied]);

  const handleTouchStart = (index: number) => {
    if (activeTimeoutRef.current) {
      clearTimeout(activeTimeoutRef.current);
    }
    setActiveLinkIndex(index);
    activeTimeoutRef.current = setTimeout(() => {
      setActiveLinkIndex(null);
      activeTimeoutRef.current = null;
    }, 150);
  };

  const handleTouchEnd = () => {
    if (activeTimeoutRef.current) {
      clearTimeout(activeTimeoutRef.current);
      activeTimeoutRef.current = null;
    }
    setActiveLinkIndex(null);
  };

  useEffect(() => {
    return () => {
      if (activeTimeoutRef.current) {
        clearTimeout(activeTimeoutRef.current);
      }
    };
  }, []);

  return (
    <section className="px-4 pt-8 md:pt-12 bg-white">
      <div className="max-w-full sm:max-w-[95%] lg:max-w-[66.67%] mx-auto text-left">
        <FadeInOnLoad delay={0}>
          <div tabIndex={-1} className="group relative flex items-baseline w-fit mb-2 outline-none">
            <h1 className="font-medium text-black transition-opacity duration-300 max-sm:group-hover:opacity-0 max-sm:group-focus-within:opacity-0">
              {personalInfo.name}
            </h1>
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center sm:static sm:w-0">
              <button
                type="button"
                aria-label="Copy email address"
                onClick={copyEmail}
                className="whitespace-nowrap text-left tracking-tighter font-roboto-mono italic font-medium text-lg sm:text-xl md:text-2xl sm:pl-4 sm:py-1 text-gray-500 cursor-pointer outline-none focus-visible:underline underline-offset-4 opacity-0 pointer-events-none transition duration-300 ease-out sm:-translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 group-hover:pointer-events-auto group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:translate-x-0 group-has-[:focus-visible]:pointer-events-auto max-sm:group-focus-within:opacity-100 max-sm:group-focus-within:pointer-events-auto"
              >
                <span className="grid">
                  <span className={`col-start-1 row-start-1 transition-opacity duration-300 ${copied ? "opacity-0" : "opacity-100"}`}>
                    {obfuscatedEmail}
                  </span>
                  <span aria-hidden={!copied} className={`col-start-1 row-start-1 transition-opacity duration-300 ${copied ? "opacity-100" : "opacity-0"}`}>
                    copied!
                  </span>
                </span>
              </button>
            </span>
          </div>
        </FadeInOnLoad>

        <FadeInOnLoad delay={150}>
          <p className="text-lg sm:text-xl font-medium italic font-recoleta text-black mb-2 leading-relaxed">
            {personalInfo.description}
          </p>
        </FadeInOnLoad>

        <FadeInOnLoad delay={300}>
          <div className="flex flex-col items-center sm:items-start sm:flex-row sm:justify-start sm:gap-6 font-roboto-mono mt-8 mb-8 sm:mt-0 sm:mb-0 gap-5">
            {personalInfo.links.map((link, index) => (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${link.name}`}
                onTouchStart={() => handleTouchStart(index)}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                className={`no-underline ${
                  activeLinkIndex === index ? "bg-gray-100" : ""
                }`}
              >
                <AnimatedUnderline className="font-medium text-sm sm:text-sm uppercase tracking-widest text-black leading-none">
                  {link.name}
                </AnimatedUnderline>
              </a>
            ))}
          </div>
        </FadeInOnLoad>
      </div>
    </section>
  );
};

export default HeroSection;
