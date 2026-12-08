import { Link } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties } from "react";
import { PillButton, VideoBackdrop } from "@/components/site/ui";
import { divisions, servicesIntro } from "@/content/site";

/** Set by a service page so that coming back from it doesn't replay the preloader. */
export const intro = { skip: false };

/** The Services page: a preloader of changing photos lifts to show the giant list of services. */
export function ServiceIndex() {
  const { top, middle, bottom, photos, names, closing } = servicesIntro;
  const [photo, setPhoto] = useState(-1); // -1 = plain black
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(() => intro.skip);

  useEffect(() => {
    intro.skip = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setDone(true);
  }, []);

  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => {
      if (leaving) setDone(true);
      else if (photo >= photos.length - 1) setLeaving(true);
      else setPhoto(photo + 1);
    }, leaving ? 900 : 280);
    return () => clearTimeout(t);
  }, [photo, leaving, done, photos.length]);

  return (
    <>
      {!done && (
        <div className={`nk-poster ${leaving ? "is-leaving" : "is-holding"}`} aria-hidden="true" data-lenis-prevent onClick={() => setLeaving(true)}>
          {photos.map((src, i) => <img key={src} src={src} alt="" className={i === photo ? "on" : ""} />)}
          <div className="nk-words">
            <p className="nk-big">{top.map((l) => <span key={l}>{l}</span>)}</p>
            <p className="nk-small">{middle.map((l) => <span key={l}>{l}</span>)}</p>
            <p className="nk-big">{bottom.map((l) => <span key={l}>{l}</span>)}</p>
          </div>
        </div>
      )}

      <div className="relative bg-black">
        <VideoBackdrop src="/about/drives-bg.mp4" sticky />
        <section className="nk-index">
          <h1 className="sr-only">One Partner. Every Possibility in Digital.</h1>
          <ul className={`nk-list ${leaving || done ? "in" : ""}`}>
            {divisions.map((d, i) => (
              <li key={d.slug} style={{ "--i": i } as CSSProperties}>
                <Link to="/services/$slug" params={{ slug: d.slug }}>
                  <span className="nk-name">{names[i]}<sup>{d.items.length}</sup></span>
                  <span className="nk-note">{d.eyebrow}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="relative z-10 px-6 pb-20 pt-8 text-center md:px-10 md:pb-36">
          <h2 className="mx-auto max-w-[1100px] text-[36px] leading-tight text-white md:text-[60px]">{closing}</h2>
          <div className="mt-10"><PillButton to="/contact">Work With Us</PillButton></div>
        </div>
      </div>
    </>
  );
}
