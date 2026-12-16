"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Tag = "div" | "section" | "li" | "article";

/**
 * Raises content 16px and fades it in once as it enters the viewport: motion that is felt, not watched.
 *
 * Content is rendered visible, and only hidden after mount when it is still below the fold, so it stays readable
 * without JavaScript and nothing already on screen flickers. Skipped entirely under prefers-reduced-motion.
 * `delay` is in seconds.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Component = "div",
  id,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: Tag;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen at mount: leave it alone.
    if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHidden(false);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
    );
    // Hiding after mount is the point of this effect: it can only run once layout is known.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHidden(true);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Component
      ref={ref as never}
      id={id}
      className={className}
      style={{
        opacity: hidden ? 0 : 1,
        transform: hidden ? "translateY(16px)" : "none",
        transition: `opacity 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}s, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}s`,
      }}
    >
      {children}
    </Component>
  );
}
