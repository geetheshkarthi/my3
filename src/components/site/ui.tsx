import { Link, useRouterState, type LinkProps } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes, type ReactNode } from "react";
import { academyUrl, contact, nav, socials } from "@/content/site";
import { policies } from "@/content/policies";

const logo = { url: "/logo-mark.png" };

export const orangeH = "font-display font-normal leading-none tracking-[-0.04em] text-primary";
export const sec = "px-6 py-20 md:py-40 md:px-10";
export const tilts = ["-rotate-3", "rotate-0", "rotate-2", "-rotate-2", "rotate-0", "rotate-3", "-rotate-1", "rotate-1"];
export const glassCard = "rounded-3xl border border-foreground/15 bg-foreground/[0.06] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_16px_40px_-16px_rgba(0,0,0,0.5)] backdrop-blur-md backdrop-saturate-150";

/** An image that is sent as AVIF (about a third of the size) when the browser can show it, and as `src` otherwise. */
export function Pic({ src, alt = "", ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  return (
    <picture>
      {src.startsWith("/") && <source srcSet={src.replace(/\.(jpe?g|png|webp)$/i, ".avif")} type="image/avif" />}
      <img src={src} alt={alt} decoding="async" {...rest} />
    </picture>
  );
}

/** Words rise from behind a mask one after another, like the links in the mobile menu. */
export function RiseText({ text, from = 0 }: { text: string; from?: number }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="rise-mask"><span className="menu-word rise-word" style={{ "--i": from + i } as CSSProperties}>{word}</span></span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * Full-bleed looping background video with a dark scrim for text contrast.
 * A small still (same name, .webp) shows at once; the video is fetched only after the page has
 * loaded and the section is near the screen.
 */
export function VideoBackdrop({ src, sticky = false }: { src: string; sticky?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let io: IntersectionObserver | undefined;
    const watch = () => {
      io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setWanted(true); io?.disconnect(); } }, { rootMargin: "60%" });
      io.observe(v);
    };
    if (document.readyState === "complete") watch();
    else window.addEventListener("load", watch, { once: true });
    return () => { window.removeEventListener("load", watch); io?.disconnect(); };
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !wanted) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");

    let cleanup: (() => void) | undefined;
    const start = () => {
      v.play().then(() => {
        cleanup?.();
      }).catch(() => {
        if (cleanup) return;
        const events = ["touchstart", "pointerdown"] as const;
        events.forEach((ev) => window.addEventListener(ev, start, { capture: true, passive: true }));
        cleanup = () => {
          events.forEach((ev) => window.removeEventListener(ev, start, { capture: true }));
          cleanup = undefined;
        };
      });
    };
    start();
    return () => cleanup?.();
  }, [src, wanted]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className={sticky ? "sticky top-0 h-[100svh] w-full overflow-hidden" : "relative h-full w-full overflow-hidden"}>
        <video
          ref={ref}
          src={wanted ? src : undefined}
          poster={src.replace(/\.mp4$/, ".webp")}
          autoPlay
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
        <div className="absolute inset-0 bg-black/55" />
      </div>
    </div>
  );
}

// Glass pill button: clean translucent frosted pill with specular highlight
export const pillGlassCls = "group overflow-hidden rounded-full border border-foreground/25 bg-foreground/[0.1] font-display text-[15px] font-medium text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_8px_24px_-6px_rgba(0,0,0,0.45)] backdrop-blur-md backdrop-saturate-150 transition-all duration-300 ease-brand hover:border-primary/60 hover:bg-foreground/[0.18]";
const pillCls = `relative inline-flex items-center justify-center px-7 py-3 hover:scale-[1.03] active:scale-[0.98] ${pillGlassCls}`;

export function PillInner({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );
}

type PillButtonProps = {
  to?: LinkProps["to"];
  href?: string;
  external?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
  children: ReactNode;
};

export function PillButton({ to, href, external, onClick, type = "button", className = "", children }: PillButtonProps) {
  const cls = className ? `${pillCls} ${className}` : pillCls;
  if (to) return <Link to={to} className={cls}><PillInner>{children}</PillInner></Link>;
  if (href) {
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={cls}
      >
        <PillInner>{children}</PillInner>
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} className={cls}>
      <PillInner>{children}</PillInner>
    </button>
  );
}

/** Tilted outlined cards that stack on top of each other while scrolling. */
export function StackCards({ items, top = 30 }: { items: { title: string; text?: string }[]; top?: number }) {
  return (
    <div className="flex flex-col items-center gap-[22vh] md:gap-[40vh] pb-[10vh] md:pb-[20vh]">
      {items.map((it, i) => (
        <div key={it.title} style={{ top: `calc(${top}vh + ${i * 10}px)` }} className={`sticky w-full max-w-[700px] rounded-3xl border border-foreground/25 bg-background/70 px-10 py-10 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_20px_50px_-12px_rgba(0,0,0,0.65)] backdrop-blur-xl backdrop-saturate-150 ${tilts[i % tilts.length]}`}>
          <h3 className="text-[36px] font-medium leading-[1] md:text-[64px]">{it.title}</h3>
          {it.text && <p className="mx-auto mt-5 max-w-[520px] text-base">{it.text}</p>}
        </div>
      ))}
    </div>
  );
}

/** Heading that stays centred and blurs as content scrolls over it. */
export function BlurHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [blur, setBlur] = useState(0);
  const [rise, setRise] = useState(1);
  useEffect(() => {
    const on = () => {
      const el = ref.current?.parentElement; if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
      setBlur(Math.min(1, Math.max(0, -(r.top + pad) / (vh * 0.6))) * 12);
      const top = ref.current!.getBoundingClientRect().top;
      setRise(Math.min(1, Math.max(0, (top - vh * 0.35) / (vh * 0.5))));
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div ref={ref} data-blur-managed className="pointer-events-none sticky top-[35vh] z-0 h-[40vh]">
      <h2 style={{ filter: `blur(${blur}px)`, opacity: (1 - blur / 30) * (1 - rise), transform: `translateY(${rise * 14}vh)` }} className={`${orangeH} text-center text-[60px] transition-[filter] duration-100 md:text-[160px]`}>{children}</h2>
    </div>
  );
}

export function PageHero({ title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="px-6 pb-12 md:pb-24 pt-32 md:pt-44 md:px-10">
      <h1 className="max-w-[1300px] text-[12vw] font-normal leading-[0.95] tracking-[-0.04em] md:text-[7vw]">{title}</h1>
      {children && <div className="mt-10 max-w-[760px] space-y-4 text-lg">{children}</div>}
    </section>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const [overHero, setOverHero] = useState(false);
  useEffect(() => {
    const on = () => {
      setOverHero(
        (pathname === "/" && window.scrollY < window.innerHeight * 1.1) ||
          (pathname === "/about" && window.scrollY < window.innerHeight - 80),
      );
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [pathname]);
  return (
    <>
      {/* Over dark heroes (home spaceship, about butterfly) the header stays dark, so the light theme never paints a white band across it */}
      <header className={`${overHero ? "theme-dark-scope" : ""} fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-gradient-to-b from-background to-transparent px-6 pb-5 pt-[max(1.25rem,env(safe-area-inset-top))] md:px-10`}>
        <Link to="/" aria-label="My3 Digital home"><img src={logo.url} alt="My3 Digital" className="h-11 w-auto md:h-14" /></Link>
        <nav className="hidden items-center gap-7 font-display text-[15px] font-medium lg:flex">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }} activeProps={{ className: "text-primary" }} className="transition-colors duration-300 ease-brand hover:text-primary">{n.label}</Link>
          ))}
          <a href={academyUrl} target="_blank" rel="noopener noreferrer" className="transition-colors duration-300 ease-brand hover:text-[#d2042d] active:text-[#d2042d] focus-visible:text-[#d2042d]">Academy</a>
        </nav>
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="-my-3 flex w-11 flex-col gap-2 py-3 lg:hidden"><span className="h-px w-full bg-strong" /><span className="h-px w-full bg-strong" /></button>
      </header>
      {open && (
        <div data-lenis-prevent className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-background px-6 py-6">
          <div className="flex items-center justify-between">
            <img src={logo.url} alt="My3 Digital" className="h-10 w-auto" />
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="font-display text-3xl">×</button>
          </div>
          <nav className="mt-14 flex flex-col">
            {/* each word rises up into place, one after another */}
            {[...nav.map((n) => ({ key: n.to, label: n.label, to: n.to })), { key: "academy", label: "Academy", to: null }].map((n, i) => (
              <div key={n.key} className="menu-row relative overflow-hidden py-2" style={{ "--i": i } as CSSProperties}>
                {n.to
                  ? <Link to={n.to} onClick={() => setOpen(false)} className="menu-word block font-display text-5xl leading-[1.1] tracking-[-0.04em] hover:text-primary">{n.label}</Link>
                  : <a href={academyUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="menu-word block font-display text-5xl leading-[1.1] tracking-[-0.04em] transition-colors duration-300 ease-brand hover:text-[#d2042d] active:text-[#d2042d] focus-visible:text-[#d2042d]">{n.label}</a>}
              </div>
            ))}
          </nav>
          <SocialLinks className="mt-auto w-full justify-between pt-10" />
        </div>
      )}
    </>
  );
}

const socialIcons: Record<(typeof socials)[number]["label"], ReactNode> = {
  LinkedIn: <path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z" />,
  X: <path fill="currentColor" d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.59-6.64 7.59H.47l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3l13.31 17.41Z" />,
  Instagram: <g fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /></g>,
  Facebook: <path fill="currentColor" d="M13.5 22v-8.2h2.8l.42-3.2H13.5V8.56c0-.93.26-1.56 1.6-1.56h1.7V4.14a22.8 22.8 0 0 0-2.48-.13c-2.46 0-4.14 1.5-4.14 4.25v2.35H7.4v3.2h2.78V22h3.32Z" />,
};

/** Square outlined social buttons, in the same style as the "Discover My3 Digital" button. */
export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`flex gap-3 ${className}`}>
      {socials.map((s) => (
        <a
          key={s.label}
          href={s.href || "#"}
          {...(s.href ? { target: "_blank", rel: "noopener noreferrer" } : { onClick: (e: React.MouseEvent) => e.preventDefault() })}
          aria-label={s.label}
          title={s.label}
          className="flex h-11 w-11 items-center justify-center border border-foreground text-foreground transition-colors duration-300 ease-brand hover:bg-foreground hover:text-background"
        >
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>{socialIcons[s.label]}</svg>
        </a>
      ))}
    </div>
  );
}

export function Footer() {
  return (
    <footer className="bg-panel pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-20">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 px-6 md:grid-cols-5 md:gap-10 md:px-10">
        <div className="col-span-2">
          <img src="/logo.png" alt="My3 Digital" loading="lazy" decoding="async" className="h-12 w-auto" />
          <p className="mt-4 font-display text-2xl tracking-[-0.02em]">Digital Excellence. Engineered for Growth.</p>
          <p className="mt-3 max-w-md text-sm text-muted-foreground">A multidisciplinary digital agency building exceptional websites, distinctive brands and intelligent growth solutions for ambitious businesses.</p>
          <SocialLinks className="mt-6" />
        </div>
        <div>
          <p className="font-label text-xs uppercase text-muted-foreground">Explore</p>
          <ul className="mt-4 space-y-2 font-display text-sm">{nav.map((n) => <li key={n.to}><Link to={n.to} className="hover:text-primary">{n.label}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-label text-xs uppercase text-muted-foreground">Policies</p>
          <ul className="mt-4 space-y-2 font-display text-sm">{policies.map((p) => <li key={p.slug}><Link to="/policies/$slug" params={{ slug: p.slug }} className="hover:text-primary">{p.short}</Link></li>)}</ul>
        </div>
        <div className="col-span-2 md:col-span-1">
          <p className="font-label text-xs uppercase text-muted-foreground">Get in Touch</p>
          <ul className="mt-4 space-y-2 font-display text-sm">
            <li><a href={`mailto:${contact.email}`} className="hover:text-primary">{contact.email}</a></li>
            <li><a href={contact.phoneHref} className="hover:text-primary">{contact.phone}</a></li>
            <li><a href={contact.whatsappHref} target="_blank" rel="noopener noreferrer" className="hover:text-[#25D366]">WhatsApp Chat</a></li>
            <li>Hyderabad · Bangalore · India</li>
          </ul>
        </div>
      </div>
      <div className="mt-16 overflow-hidden">
        <div className="marquee flex w-max whitespace-nowrap font-display text-[160px] font-medium leading-none tracking-[-0.04em] md:text-[260px]">
          {Array.from({ length: 4 }).map((_, i) => <span key={i} className="pr-10">MY3 DIGITAL</span>)}
        </div>
      </div>
      <p className="mt-6 px-6 font-label text-xs uppercase text-muted-foreground md:px-10">© 2026 My3 Digital. All Rights Reserved.</p>
    </footer>
  );
}

/** Site-wide scroll motion: section headings blur in from below and blur out as they leave the top. */
export function ScrollFX() {
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>("main h2:not([data-noblur]), main h1").forEach((el) => {
        if (el.closest("[data-blur-managed]")) return;
        const r = el.getBoundingClientRect();
        // page titles (h1) are never blurred on the way in, so the hero reads clearly on load (phones put it low on screen)
        const enter = el.tagName === "H1" ? 0 : Math.max(0, (r.top - vh * 0.75) / (vh * 0.25)); // 0 once 75% up the screen
        const leave = Math.max(0, (vh * 0.15 - r.bottom) / (vh * 0.3));
        const b = Math.min(1, Math.max(enter, leave)) * 14;
        el.style.filter = b > 0.2 ? `blur(${b.toFixed(1)}px)` : "";
        el.style.opacity = String(1 - b / 28);
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    const t = setInterval(run, 800); // catch route changes / late content
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); clearInterval(t); cancelAnimationFrame(raf); };
  }, []);
  return null;
}

/** Sitewide trailing circle cursor (fine pointers only); expands to a VIEW disc over [data-cursor="view"]. */
export function SiteCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [view, setView] = useState(false);
  const pathname = useRouterState({ select: (st) => st.location.pathname });

  useEffect(() => {
    setView(false);
  }, [pathname]);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const c = ref.current;
    if (!c) return;
    const html = document.documentElement;
    html.classList.add("wk-nocursor");

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const mouse = { ...pos };
    let raf = 0;

    const syncTarget = (target: EventTarget | null) => {
      const el = target instanceof Element ? target.closest("[data-cursor]") : null;
      const mode = el?.getAttribute("data-cursor");
      if (mode === "hide" || target instanceof HTMLIFrameElement) {
        setOn(false);
        setView(false);
      } else {
        setOn(true);
        setView(mode === "view");
      }
    };

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      syncTarget(e.target);
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        setOn(false);
        setView(false);
      }
    };
    const onClick = () => {
      requestAnimationFrame(() => syncTarget(document.elementFromPoint(mouse.x, mouse.y)));
    };
    const loop = () => {
      pos.x += (mouse.x - pos.x) * 0.35;
      pos.y += (mouse.y - pos.y) * 0.35;
      c.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("click", onClick, { passive: true });
    document.addEventListener("mouseout", onOut);
    raf = requestAnimationFrame(loop);
    return () => {
      html.classList.remove("wk-nocursor");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("click", onClick);
      document.removeEventListener("mouseout", onOut);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={ref} aria-hidden="true" className={`wk-cursor ${on ? "on" : ""} ${view ? "active" : ""}`}><span className="view">VIEW</span></div>;
}

/** Floating frosted-glass Call + WhatsApp quick actions anchored at bottom-right across all pages. */
export function FloatingContactActions() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const aboveWorkAudio = pathname === "/work" || pathname === "/work/";

  return (
    <div
      className={`fixed right-5 z-30 flex items-center gap-1 rounded-full border border-foreground/20 bg-black/65 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_12px_32px_-8px_rgba(0,0,0,0.65)] backdrop-blur-md backdrop-saturate-150 md:right-6 ${
        aboveWorkAudio
          ? "bottom-[max(4.5rem,calc(env(safe-area-inset-bottom)+3.25rem))] md:bottom-20"
          : "bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-6"
      }`}
    >
      <a
        href={contact.phoneHref}
        aria-label={`Call ${contact.phone}`}
        title={`Call ${contact.phone}`}
        className="inline-flex items-center gap-2 rounded-full px-3 py-2 font-label text-[11px] uppercase text-white transition-colors duration-300 hover:bg-white/10 hover:text-primary"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
        <span className="hidden sm:inline">Call</span>
      </a>
      <span aria-hidden="true" className="h-4 w-px bg-white/15" />
      <a
        href={contact.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className="inline-flex items-center gap-2 rounded-full px-3 py-2 font-label text-[11px] uppercase text-white transition-colors duration-300 hover:bg-[#25D366]/15 hover:text-[#25D366]"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#25D366]" fill="currentColor" aria-hidden="true">
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.96L0 24l6.3-1.65a11.87 11.87 0 0 0 5.76 1.47h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.44ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.27c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.45-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
        </svg>
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
