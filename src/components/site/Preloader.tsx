import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { preloaderWords } from "../../content/site";

/**
 * Opening curtain: greetings flip past, then the panel lifts away with a curved edge.
 * Plays once per full page load (not when moving between pages inside the site).
 * It is in the server HTML, so the page never flashes before it.
 * The Services page has its own preloader (changing photos), so this one stays out of its way.
 */
export function Preloader() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [done, setDone] = useState(() => pathname.replace(/\/$/, "") === "/services");
  const last = preloaderWords.length - 1;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return;
    }
    const wait = index === 0 ? 1000 : index === last ? 300 : 150;
    const timer = setTimeout(() => (index === last ? setLeaving(true) : setIndex(index + 1)), wait);
    return () => clearTimeout(timer);
  }, [index, last]);

  // Remove it after the lift; a timer also covers a background tab that never fires transitionend.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setDone(true), 1000);
    return () => clearTimeout(timer);
  }, [leaving]);

  if (done) return null;
  return (
    <div className={`preloader ${leaving ? "is-leaving" : "is-holding"}`} aria-hidden="true" data-lenis-prevent>
      <p className="preloader-word">{preloaderWords[index]}</p>
      {/* Curved lower edge; squashing it as the panel rises flattens the curve. */}
      <svg className="preloader-curve" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M0 0H100Q50 200 0 0Z" />
      </svg>
    </div>
  );
}
