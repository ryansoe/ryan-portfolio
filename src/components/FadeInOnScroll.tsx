"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  delay?: number;
  children: React.ReactNode;
  className?: string;
  threshold?: number;
  startAfter?: number;
}

export default function FadeInOnScroll({
  delay = 0,
  children,
  className,
  threshold = 0.1,
  startAfter = 0,
}: Props) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let observer: IntersectionObserver | undefined;
    const start = setTimeout(() => {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer?.disconnect();
          }
        },
        { threshold }
      );
      observer.observe(el);
    }, startAfter);

    return () => {
      clearTimeout(start);
      observer?.disconnect();
    };
  }, [threshold, startAfter]);

  return (
    <div
      ref={ref}
      className={`scroll-fade-animate${isVisible ? " scroll-fade-visible" : ""}${className ? ` ${className}` : ""}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
