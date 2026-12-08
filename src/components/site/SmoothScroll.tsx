import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/**
 * Smooth, eased wheel/trackpad scrolling (Apple-style) for desktops, using Lenis.
 * - Touch devices (iPhone, Android) keep their native momentum scrolling.
 * - Skipped when the visitor prefers reduced motion.
 */
export function SmoothScroll() {
  const router = useRouter();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let raf = 0;
    let lenis: { raf: (t: number) => void; stop: () => void; start: () => void; destroy: () => void } | null = null;
    let disposed = false;

    (async () => {
      const { default: Lenis } = await import("lenis");
      if (disposed) return;
      lenis = new Lenis({
        duration: 1.25,
        easing: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)), // expo-out, like apple.com
        smoothWheel: true,
        wheelMultiplier: 0.9,
      });
      (window as Window & { __my3Lenis?: unknown }).__my3Lenis = lenis;
      const loop = (time: number) => { lenis?.raf(time); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    })();

    // A scroll still gliding when a link is clicked would carry on into the next page,
    // so cancel it (stop + start resets Lenis without moving) and let the router place the page.
    const unsubscribe = router.subscribe("onBeforeNavigate", ({ pathChanged }) => {
      if (!pathChanged) return;
      lenis?.stop();
      lenis?.start();
    });

    return () => {
      unsubscribe();
      disposed = true;
      cancelAnimationFrame(raf);
      delete (window as Window & { __my3Lenis?: unknown }).__my3Lenis;
      lenis?.destroy();
    };
  }, [router]);

  return null;
}
