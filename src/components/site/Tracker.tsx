import { useEffect } from "react";

/** Reports how long each page was actually on screen (sent when the visitor leaves it). */
export function Tracker({ path }: { path: string }) {
  useEffect(() => {
    let visitor = localStorage.getItem("my3-visitor");
    if (!visitor) localStorage.setItem("my3-visitor", (visitor = crypto.randomUUID()));
    const ref = document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : "";

    let shownAt = document.visibilityState === "visible" ? Date.now() : 0;
    let total = 0;
    let sent = false;
    let scroll = 0; // the furthest point reached, as a share of the page
    const measure = () => { scroll = Math.max(scroll, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / document.documentElement.scrollHeight) * 100))); };
    const firstLook = window.setTimeout(measure, 900); // once the new page has its full height
    window.addEventListener("scroll", measure, { passive: true });
    const pause = () => { if (shownAt) { total += Date.now() - shownAt; shownAt = 0; } };
    const send = () => {
      pause();
      if (sent || total < 1000) return; // under a second is not a visit (and development mode mounts twice)
      sent = true;
      navigator.sendBeacon("/api/track", JSON.stringify({ visitor, path, seconds: Math.min(3600, Math.round(total / 1000)), referrer: ref, scroll }));
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") pause();
      else if (!shownAt) shownAt = Date.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", send);
    return () => {
      window.clearTimeout(firstLook);
      window.removeEventListener("scroll", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [path]);
  return null;
}
