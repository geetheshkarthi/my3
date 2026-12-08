import { Link } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties } from "react";
import { servicesIntro } from "@/content/site";
import { colorStackDivisions } from "./colorStackData";

/** First screen of the Services page: a poster with flashing photos lifts to show the giant service list. */
export function ServiceIndex({ onPick }: { onPick: (i: number) => void }) {
  const { top, middle, bottom, photos, names, cta } = servicesIntro;
  const [photo, setPhoto] = useState(-1); // -1 = plain black
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return;
    }
    if (leaving) {
      const t = setTimeout(() => setDone(true), 900);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      // on a fresh page load the greeting preloader goes first
      if (document.querySelector(".preloader.is-holding")) setPhoto((p) => (p === -1 ? -2 : -1));
      else if (photo >= photos.length - 1) setLeaving(true);
      else setPhoto(Math.max(0, photo + 1));
    }, 280);
    return () => clearTimeout(t);
  }, [photo, leaving, photos.length]);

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

      <section className="svs-sheet svs-hero" style={{ zIndex: 1 }}>
        <div className="svs-body">
          <h1 className="sr-only">One Partner. Every Possibility in Digital.</h1>
          <div className="nk-glow" aria-hidden="true" />
          <ul className="nk-list">
            {colorStackDivisions.map((d, i) => (
              <li key={d.slug} style={{ "--i": i } as CSSProperties}>
                <button type="button" onClick={() => onPick(i)}>
                  <span className="nk-name">{names[i]}<sup>{d.items.length}</sup></span>
                  <span className="nk-note">{d.eyebrow}</span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/contact" className="nk-cta">{cta}</Link>
        </div>
        <div className="svs-shade" />
      </section>
    </>
  );
}
