import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ribbonSlugs, websites } from "@/content/site";
import { PillButton, PillInner, pillGlassCls } from "@/components/site/ui";

export const Route = createFileRoute("/work/")({
  head: () => ({ meta: [
    { title: "Our Work | Selected Projects | My3 Digital" },
    { name: "description", content: "Selected website, e-commerce, branding, digital marketing and interactive projects by My3 Digital." },
    { property: "og:title", content: "Our Work | My3 Digital" },
    { property: "og:description", content: "Ideas brought to life. Businesses moved forward." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ],
  // the intro ribbon's pictures start downloading with this page, before the ribbon itself has loaded
  links: ribbonSlugs.map((slug, i) => ({ rel: "preload", as: "fetch", crossOrigin: "anonymous" as const, type: "image/avif", href: `/work-images/ribbon/${slug}.avif`, fetchPriority: i < 5 ? "high" as const : "auto" as const })),
  }),
  component: Work,
});

const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const BG_AUDIO_VOLUME = 0.04;

/** Text split into words (like Splitting.js), so each word can carry its own outline / fill effects. */
function Words({ text }: { text: string }) {
  const parts = text.split(" ");
  return <>{parts.map((w, i) => <span key={i}><span className="word" data-word={w}>{w}</span>{i < parts.length - 1 ? " " : ""}</span>)}</>;
}

function Work() {
  const root = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(false);
  // the open project shows its image first; the arrow button slides to its video
  const [showVideo, setShowVideo] = useState(false);
  const detailVideo = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = detailVideo.current; if (!v) return;
    if (showVideo) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
  }, [showVideo]);
  const [current, setCurrent] = useState<number | null>(null);
  const [intro, setIntro] = useState(true);
  // true while the ribbon fades out: the projects must already be behind it, or the footer shows through
  const [revealing, setRevealing] = useState(false);
  const bgVideo = useRef<HTMLVideoElement>(null);
  const introFrame = useRef<HTMLIFrameElement>(null);
  const introSection = useRef<HTMLElement>(null);
  const [soundMuted, setSoundMuted] = useState(false);
  const introRef = useRef(intro);
  introRef.current = intro;
  const mutedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const startLoopIfReady = useRef<() => void>(() => {});
  startLoopIfReady.current = () => {
    if (introRef.current || sourceRef.current || !bufferRef.current) return;
    const ctx = audioCtxRef.current;
    const gain = gainRef.current;
    if (!ctx || !gain) return;
    const src = ctx.createBufferSource();
    src.buffer = bufferRef.current;
    src.loop = true;
    src.connect(gain);
    src.start(0);
    sourceRef.current = src;
  };

  // Use Web Audio API GainNode for background sound so volume attenuation works on iPhone/iOS Safari
  // (iOS treats HTMLMediaElement.volume as read-only 1.0) while keeping the <video> itself muted.
  useEffect(() => {
    let disposed = false;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ensureAudio = () => {
      if (!audioCtxRef.current) {
        try {
          const nav = navigator as Navigator & { audioSession?: { type: string } };
          if (nav.audioSession) nav.audioSession.type = "ambient";
        } catch {
          // ignore if unsupported
        }
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.value = mutedRef.current ? 0 : BG_AUDIO_VOLUME;
        gain.connect(ctx.destination);
        audioCtxRef.current = ctx;
        gainRef.current = gain;
      }
      return audioCtxRef.current;
    };

    const ctx = ensureAudio();
    fetch("/work/work-audio.m4a")
      .then((r) => r.arrayBuffer())
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        if (disposed) return;
        bufferRef.current = decoded;
        startLoopIfReady.current();
      })
      .catch(() => {});

    const events = ["pointerdown", "mousedown", "click", "keydown", "touchstart", "touchend"] as const;
    const unlock = () => {
      if (disposed) return;
      const c = ensureAudio();
      c.resume().then(() => {
        if (disposed) return;
        if (c.state === "running") {
          setSoundMuted(mutedRef.current);
          startLoopIfReady.current();
          detach();
        }
      }).catch(() => {});
    };
    const detach = () => {
      events.forEach((ev) => window.removeEventListener(ev, unlock, { capture: true }));
      try {
        const doc = introFrame.current?.contentDocument;
        if (doc) events.forEach((ev) => doc.removeEventListener(ev, unlock, { capture: true }));
      } catch {
        // ignore cross-origin access
      }
    };
    const bindFrame = () => {
      try {
        const doc = introFrame.current?.contentDocument;
        if (doc) events.forEach((ev) => doc.addEventListener(ev, unlock, { capture: true, passive: true }));
      } catch {
        // ignore cross-origin access
      }
    };

    events.forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
    bindFrame();
    const frame = introFrame.current;
    frame?.addEventListener("load", bindFrame);

    return () => {
      disposed = true;
      detach();
      frame?.removeEventListener("load", bindFrame);
      try { sourceRef.current?.stop(); } catch { /* already stopped */ }
      sourceRef.current?.disconnect();
      sourceRef.current = null;
      bufferRef.current = null;
      gainRef.current?.disconnect();
      gainRef.current = null;
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, []);

  // Start the muted visual video and Web Audio loop once the 3D ribbon intro finishes
  useEffect(() => {
    const v = bgVideo.current;
    if (!v || intro) return;
    v.muted = true;
    v.defaultMuted = true;
    v.play().catch(() => {});

    const ctx = audioCtxRef.current;
    if (ctx) {
      ctx.resume().then(() => {
        if (ctx.state === "running") {
          setSoundMuted(mutedRef.current);
          startLoopIfReady.current();
        } else {
          setSoundMuted(true);
        }
      }).catch(() => setSoundMuted(true));
    }

    return () => {
      v.pause();
    };
  }, [intro]);

  // the background sound stops when the phone is locked or another app / tab is opened, and resumes on return
  useEffect(() => {
    const onVisibility = () => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // while the ribbon plays, the page behind it must not scroll: on a phone the browser would take every swipe
  // for scrolling that page (and cancel it for the ribbon), and the footer would slide into view
  useEffect(() => {
    if (!intro) return;
    const html = document.documentElement;
    html.classList.add("wk-intro-lock");
    window.scrollTo(0, 0);
    return () => { html.classList.remove("wk-intro-lock"); };
  }, [intro]);

  // the 3D ribbon plays first; when it finishes, GSAP crossfades out the intro into this page smoothly
  useEffect(() => {
    let handoffTween: gsap.core.Tween | null = null;
    let finishing = false;
    const hold = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); };
    const opts = { capture: true, passive: false } as const;
    type Lenis = { stop: () => void; start: () => void };
    const lenis = () => (window as Window & { __my3Lenis?: Lenis }).__my3Lenis;
    let touchTimer = 0;
    let quietTimer = 0;
    let capTimer = 0;

    // The scroll that finished the ribbon keeps coming (trackpad / wheel momentum). Swallow it until it has
    // been quiet for a moment, otherwise the projects open part-way down.
    const release = () => {
      clearTimeout(quietTimer);
      clearTimeout(capTimer);
      window.removeEventListener("wheel", onWheel, opts);
      window.scrollTo(0, 0);
      lenis()?.start();
    };
    const onWheel = (ev: Event) => {
      hold(ev);
      clearTimeout(quietTimer);
      quietTimer = window.setTimeout(release, 250);
    };

    const on = (e: MessageEvent) => {
      if (finishing || e.origin !== window.location.origin || (e.data as { type?: string } | null)?.type !== "my3-ribbon-done") return;
      finishing = true;
      window.scrollTo(0, 0);
      lenis()?.stop(); // desktop smooth scrolling listens to the wheel itself, so it has to be paused too
      window.addEventListener("wheel", onWheel, opts);
      window.addEventListener("touchmove", hold, opts);
      touchTimer = window.setTimeout(() => window.removeEventListener("touchmove", hold, opts), 700);
      quietTimer = window.setTimeout(release, 900);
      capTimer = window.setTimeout(release, 3000);

      setRevealing(true);
      const el = introSection.current;
      if (el) {
        el.style.pointerEvents = "none";
        handoffTween = gsap.to(el, {
          opacity: 0,
          duration: 0.45,
          ease: "power2.out",
          onComplete: () => {
            setIntro(false);
            // open at the top of the projects, never part-way down (or at the footer)
            window.scrollTo(0, 0);
            requestAnimationFrame(() => window.scrollTo(0, 0));
          },
        });
      } else {
        setIntro(false);
      }
    };
    window.addEventListener("message", on);
    return () => {
      window.removeEventListener("message", on);
      window.removeEventListener("touchmove", hold, opts);
      window.removeEventListener("wheel", onWheel, opts);
      clearTimeout(touchTimer);
      clearTimeout(quietTimer);
      clearTimeout(capTimer);
      lenis()?.start();
      handoffTween?.kill();
    };
  }, []);

  // start the entrance animations (as the ribbon fades away)
  useEffect(() => {
    if (intro && !revealing) return;
    const t = requestAnimationFrame(() => setLoaded(true));
    return () => cancelAnimationFrame(t);
  }, [intro, revealing]);

  // scroll progress: page (title) and each panel (start: top at screen bottom, end: bottom at 25% of the screen)
  useEffect(() => {
    const el = root.current; if (!el) return;
    const panels = Array.from(el.querySelectorAll<HTMLElement>(".panel"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      const page = -r.top / (r.height / 2);                 // 0 at the top of the page
      el.style.setProperty("--progress", String(Math.min(1, Math.max(0, page))));
      for (const p of panels) {
        const b = p.getBoundingClientRect();
        const prog = (vh - b.top) / (vh - vh * 0.25 + b.height);
        p.style.setProperty("--progress", String(Math.min(1, Math.max(0, prog))));
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [intro]);

  // Esc closes the open project; the page underneath doesn't scroll while it is open
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    document.documentElement.style.overflow = active ? "hidden" : "";
    return () => { window.removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  }, [active]);

  const open = (i: number) => { setCurrent(i); setShowVideo(false); setActive(true); };
  const close = () => { setActive(false); setTimeout(() => setCurrent((c) => (document.querySelector(".wk.active") ? c : null)), 2000); };
  const site = current != null ? websites[current] : null;

  return (
    <>
    {/* the 3D video ribbon plays first, on its own; when it ends, the projects page loads in its place */}
    {intro && (
      <section ref={introSection} className="wk-intro overflow-hidden" data-cursor="hide">
        <video
          src="/work/intro-bg.mp4"
          poster="/work/intro-bg.webp"
          autoPlay
          loop
          muted
          playsInline
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          preload="auto"
          aria-hidden="true"
          className="bg-video pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover blur-md"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/45" />
        <iframe ref={introFrame} src="/work-showcase/index.html?intro" title="My3 Digital — selected websites" allow="autoplay; fullscreen" />
        <p className="wk-intro-hint" aria-hidden="true">Scroll<span /></p>
      </section>
    )}
    <div ref={root} className={`wk ${loaded ? "loaded" : ""} ${active ? "active" : ""}`} hidden={intro && !revealing}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
          <video
            ref={bgVideo}
            src="/work/work-bg.mp4"
            poster="/work/work-bg.webp"
              loop
            muted
            playsInline
            controls={false}
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            preload="none"
            className="bg-video pointer-events-none h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-black/60" />
        </div>
      </div>
      <div className="wk-wrap">
        <h1><Words text="Our Work" /></h1>
        <p className="subhead">My3 Digital</p>
        {websites.map((w, i) => (
          <div key={w.slug} className={`panel ${i % 2 ? "even" : ""}`} data-n={i + 1} style={{ "--progress": 0 } as CSSProperties}>
            <h2><Words text={titleCase(w.title)} /></h2>
            <div className="thumb">
              <p>{w.category.replace(/ & /g, " • ")}</p>
              <div
                className="inner"
                role="button"
                tabIndex={0}
                aria-label={`Open ${titleCase(w.title)}`}
                data-cursor={active ? undefined : "view"}
                onClick={() => open(i)}
                onKeyDown={(e) => { if (e.key === "Enter") open(i); }}
              >
                <div className="slides">
                  <img loading="lazy" src={w.image} alt={`${titleCase(w.title)} website`} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* the opened project slides in from the right */}
      <div className="wk-frame" data-lenis-prevent aria-hidden={!active}>
        <button type="button" className={`wk-back inline-flex items-center px-5 py-2.5 ${pillGlassCls}`} onClick={close}><PillInner>← Go Back</PillInner></button>
        <div className="wk-detail" data-lenis-prevent>
          {site && (
            <div className="wk-detail-in" key={site.slug}>
              <div className="wk-detail-head">
                <h2 className="wk-detail-title">{site.title}</h2>
                <PillButton href={site.url} external className="wk-visit shrink-0">Visit Website</PillButton>
              </div>
              <div className="wk-media">
                <div className="wk-video">
                  <div className={`slides ${showVideo ? "on" : ""}`}>
                    <img src={site.image} alt={`${titleCase(site.title)} website`} />
                    <video ref={detailVideo} src={site.video} muted loop playsInline preload="metadata" aria-hidden={!showVideo} />
                  </div>
                </div>
                <button
                  type="button"
                  className={`wk-next relative flex w-full shrink-0 items-center justify-center px-5 py-3 text-sm md:h-12 md:w-12 md:px-0 md:py-0 md:text-lg ${pillGlassCls}`}
                  onClick={() => setShowVideo((v) => !v)}
                  aria-label={showVideo ? "Show the website image" : "Play the website video"}
                >
                  <PillInner>
                    <span className="md:hidden">{showVideo ? "← View Website Image" : "Watch Demo Video →"}</span>
                    <span className="hidden md:inline">{showVideo ? "←" : "→"}</span>
                  </PillInner>
                </button>
              </div>
              <div className="wk-facts">
                {([["Project Overview", site.overview], ["Design Approach", site.design], ["Technologies Used", site.tech], ["Project Outcome", site.outcome]] as const).map(([label, text]) => (
                  <div key={label} className="wk-fact">
                    <h3>{label}</h3>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="wk-topfade" aria-hidden="true" />
      </div>

      {!intro && !active && (
        <button
          type="button"
          onClick={() => {
            const ctx = audioCtxRef.current;
            const gain = gainRef.current;
            if (!ctx || !gain) return;
            const nextMuted = ctx.state !== "running" ? false : !mutedRef.current;
            mutedRef.current = nextMuted;
            setSoundMuted(nextMuted);
            gain.gain.setValueAtTime(nextMuted ? 0 : BG_AUDIO_VOLUME, ctx.currentTime);
            ctx.resume().then(() => startLoopIfReady.current()).catch(() => {});
          }}
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 inline-flex items-center gap-2 rounded-full border border-foreground/25 bg-black/60 px-4 py-2 font-label text-xs uppercase text-white backdrop-blur-md transition-colors duration-300 hover:border-primary hover:text-primary md:bottom-6 md:right-6"
          aria-label={soundMuted ? "Unmute background audio" : "Mute background audio"}
        >
          {soundMuted ? "Sound Off" : "Sound On"}
        </button>
      )}

    </div>
    </>
  );
}
