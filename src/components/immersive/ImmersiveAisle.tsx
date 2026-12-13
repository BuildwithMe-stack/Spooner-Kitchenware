"use client";

import { ArrowDown, BookOpen, Camera, MessageCircle, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { locationName, whatsAppCatalogueUrl, whatsAppUrl } from "@/lib/data";
import { aisleStops, instagramUrl } from "@/lib/immersiveMedia";
import type { AisleScene } from "./aisleScene";
import { chapterAnchor, chapterOpacity, chapterRanges, clamp01 } from "./aisleTimeline";

type Mode = "poster" | "live" | "static";

const LOGO_SRC = "/immersive/logo.webp";
const POSTER_SRC = "/immersive/aisle-poster.webp";

export function ImmersiveAisle() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<Mode>("poster");

  const ranges = useMemo(() => chapterRanges(aisleStops.length), []);
  const chapterLabels = useMemo(
    () => ["Start", ...aisleStops.map((stop) => stop.eyebrow.split("· ")[1] ?? stop.id), "Visit us"],
    []
  );

  // Scroll progress drives both the WebGL camera and the HTML chapters.
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !supportsWebGL()) {
      setMode("static");
      return;
    }

    let scene: AisleScene | null = null;
    let cancelled = false;
    let ticking = false;
    const last = ranges.length - 1;

    const readProgress = () => {
      const rect = root.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      return travel > 0 ? clamp01(-rect.top / travel) : 0;
    };

    const applyChapters = (p: number) => {
      let current = 0;
      let best = -1;
      ranges.forEach((range, index) => {
        const el = chapterRefs.current[index];
        const opacity = chapterOpacity(p, range, index === 0, index === last);
        if (opacity > best) {
          best = opacity;
          current = index;
        }
        if (!el) return;
        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - opacity) * 18).toFixed(1)}px, 0)`;
        el.inert = opacity < 0.5;
      });
      dotRefs.current.forEach((dot, index) => {
        if (!dot) return;
        if (index === current) dot.setAttribute("aria-current", "step");
        else dot.removeAttribute("aria-current");
      });
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      root.dataset.chapter = String(current);
    };

    const update = () => {
      ticking = false;
      const p = readProgress();
      applyChapters(p);
      scene?.setProgress(p);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    const onResize = () => {
      scene?.resize(canvas.clientWidth, canvas.clientHeight);
      update();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      scene?.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        -((event.clientY / window.innerHeight) * 2 - 1)
      );
    };

    const visibility = new IntersectionObserver(
      ([entry]) => scene?.setActive(entry.isIntersecting && !document.hidden),
      { rootMargin: "100px 0px" }
    );
    const onVisibility = () => scene?.setActive(!document.hidden);
    const onReducedChange = () => {
      if (reduced.matches) {
        scene?.dispose();
        scene = null;
        setMode("static");
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onReducedChange);

    import("./aisleScene")
      .then(({ createAisleScene }) => {
        if (cancelled) return;
        scene = createAisleScene(canvas, {
          stops: aisleStops,
          logoSrc: LOGO_SRC,
          onReady: () => {
            if (!cancelled) setMode("live");
          },
          onError: () => {
            if (cancelled) return;
            scene?.dispose();
            scene = null;
            setMode("static");
          }
        });
        scene.setProgress(readProgress());
        visibility.observe(root);
      })
      .catch(() => {
        if (!cancelled) setMode("static");
      });

    return () => {
      cancelled = true;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onReducedChange);
      visibility.disconnect();
      scene?.dispose();
      scene = null;
    };
  }, [ranges]);

  // In static mode every chapter is shown in normal flow.
  useEffect(() => {
    if (mode !== "static") return;
    chapterRefs.current.forEach((el) => {
      if (!el) return;
      el.style.opacity = "";
      el.style.transform = "";
      el.inert = false;
    });
  }, [mode]);

  const goToChapter = (index: number) => {
    const root = rootRef.current;
    if (!root) return;
    const travel = root.offsetHeight - window.innerHeight;
    const anchor = chapterAnchor(ranges[index], index === 0, index === ranges.length - 1);
    const top = root.getBoundingClientRect().top + window.scrollY + travel * anchor;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  };

  const setChapterRef = (index: number) => (el: HTMLDivElement | null) => {
    chapterRefs.current[index] = el;
  };

  return (
    <section
      ref={rootRef}
      className={`aisle aisle--${mode}`}
      aria-label="Walk the Spooner Kitchenware aisle"
      style={{ ["--aisle-stops" as string]: aisleStops.length }}
    >
      <div className="aisle-stage">
        {/* Poster reserves the stage and shows until the 3D scene is ready. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="aisle-poster" src={POSTER_SRC} alt="" aria-hidden="true" />
        <canvas ref={canvasRef} className="aisle-canvas" aria-hidden="true" />
        <div className="aisle-vignette" aria-hidden="true" />

        <div className="aisle-chapters">
          <div ref={setChapterRef(0)} className="aisle-chapter aisle-chapter--hero">
            <span className="eyebrow">{locationName} · Nairobi</span>
            <h1>Every kitchen starts here.</h1>
            <p>
              Cookware, tableware, knives, appliances and restaurant supplies. Walk the aisle
              below, or jump straight to the shop.
            </p>
            <div className="hero-actions">
              <Link className="primary-button" href="/shop">
                <ShoppingBag aria-hidden="true" size={18} />
                Shop now
              </Link>
              <a className="secondary-button" href={whatsAppCatalogueUrl}>
                <BookOpen aria-hidden="true" size={18} />
                WhatsApp catalogue
              </a>
            </div>
            <span className="aisle-scroll-cue" aria-hidden="true">
              <ArrowDown size={16} />
              Scroll to explore
            </span>
          </div>

          {aisleStops.map((stop, index) => (
            <div
              key={stop.id}
              ref={setChapterRef(index + 1)}
              className={`aisle-chapter aisle-chapter--stop ${index % 2 === 0 ? "is-right" : "is-left"}`}
            >
              {/* Static/reduced-motion view shows the media inline. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="aisle-chapter-media"
                src={stop.media.kind === "video" ? stop.media.poster ?? "" : stop.media.src}
                alt={stop.media.alt}
                loading="lazy"
              />
              <div className="aisle-chapter-copy">
                <span className="eyebrow">{stop.eyebrow}</span>
                <h2>{stop.title}</h2>
                <p>{stop.text}</p>
                <Link className="primary-button" href={stop.href}>
                  <ShoppingBag aria-hidden="true" size={18} />
                  {stop.cta}
                </Link>
              </div>
            </div>
          ))}

          <div ref={setChapterRef(aisleStops.length + 1)} className="aisle-chapter aisle-chapter--finale">
            <span className="eyebrow">Visit the real aisle</span>
            <h2>Come in, or order from your phone.</h2>
            <p>
              Find us at {locationName}, browse the full range in our WhatsApp catalogue, and
              follow new stock as it lands on Instagram.
            </p>
            <div className="hero-actions">
              <Link className="primary-button" href="/shop">
                <ShoppingBag aria-hidden="true" size={18} />
                Shop all products
              </Link>
              <a className="secondary-button" href={whatsAppCatalogueUrl}>
                <BookOpen aria-hidden="true" size={18} />
                WhatsApp catalogue
              </a>
              <a className="secondary-button" href={whatsAppUrl}>
                <MessageCircle aria-hidden="true" size={18} />
                Chat
              </a>
              <a className="secondary-button" href={instagramUrl} rel="noopener" target="_blank">
                <Camera aria-hidden="true" size={18} />
                Instagram
              </a>
            </div>
          </div>
        </div>

        <nav className="aisle-nav" aria-label="Aisle chapters" hidden={aisleStops.length === 0}>
          {chapterLabels.map((label, index) => (
            <button
              key={label}
              ref={(el) => {
                dotRefs.current[index] = el;
              }}
              type="button"
              onClick={() => goToChapter(index)}
              aria-label={`Go to ${label}`}
              aria-current={index === 0 ? "step" : undefined}
            >
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <span className="aisle-progress" aria-hidden="true">
          <span ref={barRef} />
        </span>
      </div>
    </section>
  );
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
