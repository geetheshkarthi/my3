import { useEffect, useRef } from "react";
import { ServiceIndex } from "./ServiceIndex";

/**
 * The Services page as two full-screen sheets: the poster stays pinned while the list of
 * services slides up over it, dimming and shrinking the poster. Each name opens its own page.
 */
export function ServiceSheets() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current; if (!el) return;
    const sheets = Array.from(el.querySelectorAll<HTMLElement>(".svs-sheet"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      sheets.forEach((s, i) => {
        const next = sheets[i + 1];
        const c = next ? Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / vh)) : 0;
        s.style.setProperty("--cover", reduce ? "0" : c.toFixed(4));
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={root} className="svs">
      <ServiceIndex />
    </div>
  );
}
