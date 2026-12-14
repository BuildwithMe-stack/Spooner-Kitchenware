"use client";

import { ArrowRight, BookOpen, Check, Plus, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCommerce } from "@/lib/commerce";
import {
  categories,
  formatPrice,
  locationName,
  products,
  whatsAppCatalogueUrl,
  whatsAppUrl,
  type Product
} from "@/lib/data";
import { CategoryIcon } from "./KitchenIcons";

/** Where each category lives in the drawn kitchen (pin in scene units, 1200 x 640). */
const spots = [
  { slug: "plates", label: "Plate shelf", x: 165, y: 70 },
  { slug: "storage", label: "Pantry jars", x: 215, y: 196 },
  { slug: "knives", label: "Knife block", x: 120, y: 296 },
  { slug: "kitchen-tools", label: "Sink & tools", x: 600, y: 318 },
  { slug: "cups-mugs", label: "Mug rail", x: 812, y: 136 },
  { slug: "electrical-appliances", label: "Blender", x: 845, y: 262 },
  { slug: "pots-pans", label: "Stove", x: 985, y: 296 },
  { slug: "baking", label: "Oven", x: 1020, y: 500 },
  { slug: "restaurant-supplies", label: "Prep table", x: 230, y: 440 }
];

const W = 1200;
const H = 640;

/**
 * Homepage entry: an illustrated kitchen. Tapping the stove, shelves, sink and
 * so on opens that category's products in a panel beside (or below) the scene.
 */
export function KitchenExplorer() {
  const [active, setActive] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [entering, setEntering] = useState(true);

  // The scene's pop-in plays once, on arrival only.
  useEffect(() => {
    const id = window.setTimeout(() => setEntering(false), 1800);
    return () => window.clearTimeout(id);
  }, []);

  const category = categories.find((item) => item.slug === active);
  const items = useMemo(
    () => (category ? products.filter((product) => product.category === category.name) : []),
    [category]
  );

  // Phones see a panorama: start it centred on the sink.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2 - 40;
    }
  }, []);

  // Gentle pointer parallax on desktop.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Ease toward the pointer every frame, and stop once settled.
    let frame = 0;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    const tick = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      stage.style.setProperty("--px", current.x.toFixed(4));
      stage.style.setProperty("--py", current.y.toFixed(4));
      const settled = Math.abs(target.x - current.x) < 0.0005 && Math.abs(target.y - current.y) < 0.0005;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      target.x = (event.clientX - rect.left) / rect.width - 0.5;
      target.y = (event.clientY - rect.top) / rect.height - 0.5;
      kick();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const choose = (slug: string) => {
    const opening = active !== slug;
    setActive(opening ? slug : null);
    if (!opening || !window.matchMedia("(max-width: 860px)").matches) return;
    const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    // Phones: glide the panorama to the spot, then bring the panel into view.
    const el = scrollRef.current;
    const spot = spots.find((item) => item.slug === slug);
    if (el && spot) {
      el.scrollTo({ left: (spot.x / W) * el.scrollWidth - el.clientWidth / 2, behavior: smooth });
    }
    window.setTimeout(
      () => panelRef.current?.scrollIntoView({ behavior: smooth, block: "nearest" }),
      smooth === "smooth" ? 450 : 0
    );
  };

  return (
    <section className="kitchen-explorer" aria-labelledby="explorer-title">
      <div className="explorer-intro">
        <span className="eyebrow">{locationName} · Nairobi</span>
        <h1 id="explorer-title">
          {["Step", "into", "our", "kitchen."].map((word, index) => (
            <span key={word}>
              <span className="hero-word" style={{ ["--w" as string]: index }}>
                {word}
              </span>{" "}
            </span>
          ))}
        </h1>
        <p>Tap the stove, the shelves, the sink or the oven to see what we stock there, with prices.</p>
      </div>

      <div className={`explorer-stage ${active ? "has-active" : ""}`} ref={stageRef}>
        <div className="explorer-scroll" ref={scrollRef}>
          <div className={`explorer-scene ${entering ? "is-entering" : ""}`}>
            <KitchenScene active={active} />
            {spots.map((spot, index) => {
              const name = categories.find((item) => item.slug === spot.slug)?.name ?? spot.label;
              return (
                <button
                  key={spot.slug}
                  type="button"
                  className={`explorer-pin ${active === spot.slug ? "is-active" : ""}`}
                  style={{
                    left: `${(spot.x / W) * 100}%`,
                    top: `${(spot.y / H) * 100}%`,
                    ["--i" as string]: index
                  }}
                  aria-pressed={active === spot.slug}
                  aria-label={`${spot.label}: ${name}`}
                  onClick={() => choose(spot.slug)}
                >
                  <span className="pin-dot" aria-hidden="true" />
                  <span className="pin-label" aria-hidden="true">
                    {spot.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="explorer-swipe" aria-hidden="true">
          Swipe to look around
        </p>

        <div className="explorer-panel" ref={panelRef} aria-live="polite">
          {category ? (
            <div className="panel-inner" key={category.slug}>
              <div className="panel-head">
                <span className="panel-icon">
                  <CategoryIcon slug={category.slug} size={26} />
                </span>
                <div>
                  <span className="eyebrow">{spots.find((spot) => spot.slug === category.slug)?.label}</span>
                  <h2>{category.name}</h2>
                </div>
                <button className="panel-close" type="button" aria-label="Close" onClick={() => setActive(null)}>
                  <X aria-hidden="true" size={18} />
                </button>
              </div>
              <p className="panel-copy">{category.description}</p>
              {items.length ? (
                <ul className="panel-list">
                  {items.map((product, index) => (
                    <PanelItem product={product} index={index} key={product.id} />
                  ))}
                </ul>
              ) : (
                <p className="panel-empty">
                  New stock is on the way.{" "}
                  <a href={`${whatsAppUrl}?text=${encodeURIComponent(`Hi Spooner, do you have ${category.name}?`)}`}>
                    Ask us on WhatsApp
                  </a>
                </p>
              )}
              <Link className="panel-more" href={`/shop?category=${category.slug}`}>
                See all {category.name}
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>
          ) : (
            <div className="panel-inner panel-welcome" key="welcome">
              <span className="panel-tap" aria-hidden="true" />
              <h2>Tap anything in the kitchen</h2>
              <p>Each spot opens that part of our range. Add to your bag, or send the list to us on WhatsApp.</p>
              <div className="hero-actions">
                <a className="primary-button" href="#catalogue">
                  Browse everything
                </a>
                <a className="secondary-button" href={whatsAppCatalogueUrl}>
                  <BookOpen aria-hidden="true" size={18} />
                  WhatsApp catalogue
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="category-pills explorer-chips" role="group" aria-label="Jump to a spot in the kitchen">
        {spots.map((spot) => {
          const name = categories.find((item) => item.slug === spot.slug)?.name ?? spot.label;
          return (
            <button
              key={spot.slug}
              type="button"
              aria-pressed={active === spot.slug}
              onClick={() => choose(spot.slug)}
            >
              <CategoryIcon slug={spot.slug} size={18} />
              {name}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PanelItem({ product, index }: { product: Product; index: number }) {
  const { addToCart } = useCommerce();
  const [added, setAdded] = useState(false);
  const price = product.salePrice ?? product.price;

  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1400);
    return () => window.clearTimeout(id);
  }, [added]);

  return (
    <li className="panel-item" style={{ ["--i" as string]: index }}>
      <Link href={`/product/${product.slug}`} className="panel-thumb">
        <Image src={product.image} alt="" width={120} height={120} sizes="64px" />
      </Link>
      <div>
        <Link href={`/product/${product.slug}`}>
          <strong>{product.name}</strong>
        </Link>
        <span className="price-tag">{formatPrice(price)}</span>
      </div>
      <button
        type="button"
        className={`card-add ${added ? "is-added" : ""}`}
        disabled={product.stock <= 0}
        onClick={() => {
          addToCart(product.id);
          setAdded(true);
        }}
        aria-label={`Add ${product.name} to bag`}
      >
        {added ? <Check aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={16} />}
        {added ? "Added" : "Add"}
      </button>
    </li>
  );
}

/** The drawn kitchen. Each category's object is a group that lifts when active. */
function KitchenScene({ active }: { active: string | null }) {
  const spot = (slug: string) => `spot spot-${slug} ${active === slug ? "is-active" : ""}`;
  return (
    <svg
      className="kitchen-svg"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Illustrated kitchen"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <pattern id="tiles" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#fdf6f7" />
          <path d="M40 0H0V40" fill="none" stroke="#f0dde2" strokeWidth="2" />
        </pattern>
        <radialGradient id="ovenGlow" cx="50%" cy="60%" r="60%">
          <stop offset="0%" stopColor="#f6a96b" />
          <stop offset="100%" stopColor="#5a1428" />
        </radialGradient>
        <linearGradient id="wallShade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#f6e4e8" />
          <stop offset="100%" stopColor="#fdf5f6" />
        </linearGradient>
        <linearGradient id="cabinet" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#962247" />
          <stop offset="100%" stopColor="#7c1a38" />
        </linearGradient>
        <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#d79a68" />
          <stop offset="100%" stopColor="#b97a4b" />
        </linearGradient>
        <linearGradient id="glass" x1="0" x2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="steel" x1="0" x2="1">
          <stop offset="0%" stopColor="#c9ced3" />
          <stop offset="45%" stopColor="#eef1f3" />
          <stop offset="100%" stopColor="#aeb5bc" />
        </linearGradient>
      </defs>

      {/* Back wall layer */}
      <g className="layer-back">
        <rect width={W} height={H} fill="url(#wallShade)" />
        <rect y="290" width={W} height="92" fill="url(#tiles)" />

        {/* Window */}
        <g className="kitchen-window">
          <rect x="470" y="50" width="240" height="200" rx="6" fill="#fdeee4" />
          <circle className="sun" cx="650" cy="105" r="26" fill="#f6c177" />
          <g className="cloud">
            <ellipse cx="540" cy="120" rx="34" ry="14" fill="#ffffff" />
            <ellipse cx="562" cy="110" rx="22" ry="14" fill="#ffffff" />
          </g>
          <rect x="470" y="50" width="240" height="200" rx="6" fill="none" stroke="#ffffff" strokeWidth="12" />
          <path d="M590 50v200M470 150h240" stroke="#ffffff" strokeWidth="8" />
          <rect x="456" y="250" width="268" height="12" rx="3" fill="#ead2d8" />
          <path d="M488 250c0-14 10-22 18-22s16 8 16 22z" fill="#5f8f5a" />
          <rect x="492" y="238" width="26" height="14" rx="3" fill="#b4385d" />
        </g>

        {/* Hood */}
        <path d="M990 0h70v70h-70z" fill="#e7dadd" />
        <path d="M940 70h170l26 110H914z" fill="#efe4e6" stroke="#dcc8cd" strokeWidth="3" />
        <rect x="914" y="176" width="222" height="12" rx="3" fill="#dcc8cd" />

        {/* Shelves */}
        <rect x="44" y="144" width="362" height="8" rx="4" fill="#3a0b1b" opacity="0.08" />
        <rect x="44" y="270" width="362" height="8" rx="4" fill="#3a0b1b" opacity="0.08" />
        <rect x="40" y="132" width="370" height="12" rx="3" fill="url(#wood)" stroke="#a96c42" strokeWidth="2" />
        <rect x="40" y="258" width="370" height="12" rx="3" fill="url(#wood)" stroke="#a96c42" strokeWidth="2" />
        <path d="M70 144v14M380 144v14M70 270v14M380 270v14" stroke="#a96c42" strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* Plates on the top shelf */}
      <g className={spot("plates")}>
        {[90, 158, 226].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="96" r="34" fill="#ffffff" stroke="#e7c9d1" strokeWidth="3" />
            <circle cx={cx} cy="96" r="20" fill="none" stroke="#b4385d" strokeWidth="3" />
            <path d={`M${cx - 24} 80a28 28 0 0 1 18 -12`} stroke="#f3dde3" strokeWidth="4" strokeLinecap="round" fill="none" />
          </g>
        ))}
        <ellipse cx="335" cy="128" rx="50" ry="6" fill="#ffffff" stroke="#e7c9d1" strokeWidth="3" />
        <ellipse cx="335" cy="117" rx="46" ry="6" fill="#ffffff" stroke="#e7c9d1" strokeWidth="3" />
        <path d="M295 104q40 22 80 0" fill="#ffffff" stroke="#8b1e3f" strokeWidth="3" />
      </g>

      {/* Pantry jars on the second shelf */}
      <g className={spot("storage")}>
        {[
          { x: 62, h: 64, fill: "#e6b76a" },
          { x: 130, h: 82, fill: "#b4385d" },
          { x: 198, h: 56, fill: "#9c6b4a" },
          { x: 266, h: 74, fill: "#f2e2c4" },
          { x: 334, h: 60, fill: "#7a9a5a" }
        ].map((jar) => (
          <g key={jar.x}>
            <rect x={jar.x} y={258 - jar.h} width="52" height={jar.h} rx="8" fill="#ffffff" stroke="#e1c3cb" strokeWidth="3" />
            <rect x={jar.x + 5} y={258 - jar.h * 0.6} width="42" height={jar.h * 0.6 - 4} rx="5" fill={jar.fill} />
            <rect x={jar.x - 3} y={250 - jar.h} width="58" height="12" rx="4" fill="#8b1e3f" />
            <rect x={jar.x + 8} y={266 - jar.h} width="7" height={jar.h - 22} rx="3.5" fill="url(#glass)" />
          </g>
        ))}
      </g>

      {/* Mug rail */}
      <g className={spot("cups-mugs")}>
        <path d="M740 118h150" stroke="#a96c42" strokeWidth="6" strokeLinecap="round" />
        {[
          { x: 762, fill: "#8b1e3f" },
          { x: 812, fill: "#ffffff" },
          { x: 862, fill: "#e6b76a" }
        ].map((mug, index) => (
          <g key={mug.x} className="mug" style={{ ["--m" as string]: index }}>
            <path d={`M${mug.x} 118v10`} stroke="#6b4a3a" strokeWidth="3" />
            <rect x={mug.x - 15} y="140" width="30" height="34" rx="5" fill={mug.fill} stroke="#8b1e3f" strokeWidth="3" />
            <path d={`M${mug.x + 15} 147h4a7 7 0 0 1 0 14h-4`} fill="none" stroke="#8b1e3f" strokeWidth="3" />
            <path d={`M${mug.x} 128q0 6 -4 12`} fill="none" stroke="#6b4a3a" strokeWidth="3" />
          </g>
        ))}
      </g>

      {/* Counter and cabinets */}
      <g className="layer-mid">
        <rect y="380" width={W} height="14" fill="#efe1d8" />
        <rect y="392" width={W} height="10" fill="#d8c0b2" />
        <rect y="402" width="890" height="188" fill="url(#cabinet)" />
        <rect y="402" width="890" height="8" fill="#3a0b1b" opacity="0.18" />
        <rect y="374" width={W} height="6" fill="#3a0b1b" opacity="0.06" />
        {[0, 148, 296, 444, 592, 740].map((x) => (
          <g key={x}>
            <rect x={x + 10} y="414" width="128" height="164" rx="6" fill="none" stroke="#6e1530" strokeWidth="4" />
            <rect x={x + 62} y="428" width="24" height="6" rx="3" fill="#f1c6d1" />
          </g>
        ))}
        <rect y="590" width={W} height="50" fill="#efdce1" />
        <rect y="590" width={W} height="10" fill="#3a0b1b" opacity="0.08" />
        <rect y="590" width={W} height="6" fill="#e2c7cf" />
      </g>

      {/* Knife block and board */}
      <g className={spot("knives")}>
        <path d="M150 288l20 -54M134 286l12 -56M118 290l4 -48" stroke="#2a1a17" strokeWidth="9" strokeLinecap="round" />
        <path d="M86 380l18 -92 72 10v82z" fill="#c98a5a" stroke="#a96c42" strokeWidth="3" />
        <rect x="200" y="364" width="170" height="16" rx="8" fill="#d9a16f" stroke="#a96c42" strokeWidth="3" />
        <circle cx="250" cy="352" r="13" fill="#d9453b" />
        <path d="M250 339v-5" stroke="#5f8f5a" strokeWidth="3" strokeLinecap="round" />
        <path d="M300 360l60 -16 6 8-62 12z" fill="#dfe3e7" stroke="#9aa3ab" strokeWidth="2" />
      </g>

      {/* Sink, tap and the utensil jar */}
      <g className={spot("kitchen-tools")}>
        <rect x="490" y="378" width="200" height="8" rx="4" fill="#bfaaa0" />
        <path d="M590 380v-60a26 26 0 0 1 52 0v8" fill="none" stroke="url(#steel)" strokeWidth="10" strokeLinecap="round" />
        <path d="M590 380v-60a26 26 0 0 1 52 0v8" fill="none" stroke="#9aa3ab" strokeWidth="2" opacity="0.6" />
        <circle className="drip" cx="642" cy="340" r="4" fill="#8fc3e0" />
        <rect x="712" y="318" width="44" height="62" rx="8" fill="#ffffff" stroke="#e1c3cb" strokeWidth="3" />
        <path d="M722 318l-10 -48M734 318v-58M746 318l12 -44" stroke="#a96c42" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="712" cy="262" rx="9" ry="14" fill="#d9a16f" />
        <path d="M734 260c-10 -10 -10 -26 0 -32 10 6 10 22 0 32" fill="none" stroke="#9aa3ab" strokeWidth="3" />
        <rect x="750" y="262" width="18" height="16" rx="3" fill="#2a1a17" />
      </g>

      {/* Blender */}
      <g className={spot("electrical-appliances")}>
        <g className="blender">
          <rect x="818" y="344" width="60" height="36" rx="8" fill="#3a0b1b" />
          <circle cx="848" cy="362" r="6" fill="#f1c6d1" />
          <path d="M824 344l-6 -74h72l-6 74z" fill="#eef5f8" stroke="#9fb6c2" strokeWidth="3" />
          <path className="smoothie" d="M823 336l-4 -40h70l-4 40z" fill="#e88aa5" />
          <path d="M830 334l-4 -56" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
          <rect x="814" y="260" width="80" height="12" rx="5" fill="#3a0b1b" />
        </g>
      </g>

      {/* Stove: cooktop, pot, pan, flames, steam */}
      <g className={spot("pots-pans")}>
        <g className="steam-group" fill="none" stroke="#d9c4ca" strokeWidth="4" strokeLinecap="round">
          <path className="steam-line" d="M960 300c-10 -14 10 -22 0 -36s10 -22 0 -36" pathLength={1} />
          <path className="steam-line" d="M990 296c-10 -14 10 -22 0 -36s10 -22 0 -36" pathLength={1} />
          <path className="steam-line" d="M1020 300c-10 -14 10 -22 0 -36s10 -22 0 -36" pathLength={1} />
        </g>
        <g className="flames">
          {[950, 975, 1000, 1025, 1075, 1100].map((x, index) => (
            <path key={x} className="flame" style={{ ["--f" as string]: index }} d={`M${x} 384c-6 -6 -4 -14 0 -18 4 4 6 12 0 18z`} fill="#f08a3c" />
          ))}
        </g>
        <rect x="934" y="306" width="110" height="72" rx="8" fill="url(#steel)" stroke="#8f989f" strokeWidth="3" />
        <rect x="950" y="318" width="8" height="50" rx="4" fill="#ffffff" opacity="0.8" />
        <rect x="926" y="300" width="126" height="10" rx="5" fill="#8b1e3f" />
        <rect x="981" y="290" width="16" height="10" rx="4" fill="#3a0b1b" />
        <path d="M934 322h-14M1044 322h14" stroke="#3a0b1b" strokeWidth="7" strokeLinecap="round" />
        <path d="M1060 366h70l-6 14h-58z" fill="#2a2a2e" />
        <path d="M1130 370l50 -10" stroke="#3a0b1b" strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Oven */}
      <g className={spot("baking")}>
        <rect x="900" y="402" width="250" height="188" rx="6" fill="#efe7e9" stroke="#d7c3c8" strokeWidth="3" />
        {[940, 980, 1020, 1060, 1100].map((cx) => (
          <circle key={cx} cx={cx} cy="424" r="8" fill="#3a0b1b" />
        ))}
        <rect x="922" y="444" width="206" height="10" rx="5" fill="#bfaaa0" />
        <rect className="oven-window" x="930" y="466" width="190" height="104" rx="12" fill="url(#ovenGlow)" />
        <path d="M968 548h114" stroke="#c9ced3" strokeWidth="5" strokeLinecap="round" />
        <path d="M944 478l40 0l-26 80h-14z" fill="#ffffff" opacity="0.12" />
        <path className="bread" d="M990 546c0 -26 70 -26 70 0z" fill="#d9a16f" stroke="#a96c42" strokeWidth="3" />
        <path d="M1008 532l8 -6M1024 530l8 -6M1040 532l8 -6" stroke="#a96c42" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Foreground prep table with restaurant gear */}
      <g className="layer-front">
        <g className={spot("restaurant-supplies")}>
          <rect x="40" y="586" width="320" height="10" rx="4" fill="#a96c42" />
          <path d="M60 484v146M340 484v146" stroke="#a96c42" strokeWidth="12" strokeLinecap="round" />
          <rect x="28" y="470" width="344" height="16" rx="5" fill="url(#wood)" stroke="#a96c42" strokeWidth="3" />
          <ellipse cx="200" cy="632" rx="190" ry="7" fill="#3a0b1b" opacity="0.1" />
          <rect x="74" y="388" width="116" height="82" rx="8" fill="url(#steel)" stroke="#8f989f" strokeWidth="3" />
          <rect x="88" y="400" width="8" height="60" rx="4" fill="#ffffff" opacity="0.8" />
          <rect x="66" y="382" width="132" height="10" rx="5" fill="#9aa3ab" />
          <path d="M74 408h-12M190 408h12" stroke="#5a6068" strokeWidth="7" strokeLinecap="round" />
          <path d="M214 470v-14h140v14z" fill="#c9ced3" stroke="#8f989f" strokeWidth="3" />
          <path d="M222 456c0 -40 124 -40 124 0z" fill="url(#steel)" stroke="#8f989f" strokeWidth="3" />
          <circle cx="284" cy="418" r="6" fill="#3a0b1b" />
          {[548, 560, 572].map((y) => (
            <rect key={y} x="88" y={y} width="224" height="10" rx="3" fill="#dfe3e7" stroke="#9aa3ab" strokeWidth="2" />
          ))}
        </g>
      </g>
    </svg>
  );
}
