"use client";

import { ArrowRight, BookOpen, Check, Plus, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCommerce } from "@/lib/commerce";
import {
  categories,
  formatPrice,
  isPriceOnRequest,
  locationName,
  products,
  whatsAppCatalogueUrl,
  whatsAppUrl,
  type Product
} from "@/lib/data";
import { CategoryIcon } from "./KitchenIcons";

/** Where each category sits in the rendered kitchen (percent of the image, from scripts/render-kitchen.py). */
const spots = [
  { slug: "plates", label: "Plate shelf", x: 15.3, y: 12.9 },
  { slug: "storage", label: "Pantry jars", x: 20.3, y: 31.8 },
  { slug: "knives", label: "Knife block", x: 36.8, y: 48.0 },
  { slug: "kitchen-tools", label: "Sink & tools", x: 51.3, y: 45.5 },
  { slug: "cups-mugs", label: "Mug rail", x: 66.9, y: 23.1 },
  { slug: "electrical-appliances", label: "Blender", x: 70.4, y: 46.2 },
  { slug: "pots-pans", label: "Stove", x: 81.7, y: 50.1 },
  { slug: "baking", label: "Oven", x: 86.6, y: 74.0 },
  { slug: "restaurant-supplies", label: "Prep table", x: 32.7, y: 62.8 }
];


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
  const focus = spots.find((item) => item.slug === active);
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
      el.scrollTo({ left: (spot.x / 100) * el.scrollWidth - el.clientWidth / 2, behavior: smooth });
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
          <div className="explorer-frame">
          <div
            className={`explorer-scene ${entering ? "is-entering" : ""} ${focus ? "is-zoomed" : ""}`}
            style={focus ? { ["--fx" as string]: `${focus.x}%`, ["--fy" as string]: `${focus.y}%` } : undefined}
          >
            <div className="scene-photo">
              <Image
                src="/images/kitchen-render.webp"
                alt="A kitchen with a stove and oven, plate shelf, pantry jars, knife block, sink, mug rail, blender and prep table"
                fill
                priority
                sizes="(max-width: 860px) 900px, 1400px"
              />
            </div>
            <div className="scene-glint" aria-hidden="true" />
            <svg className="scene-steam" viewBox="0 0 60 120" aria-hidden="true">
              <path d="M18 118c-8-14 8-22 0-36s8-22 0-36" pathLength={1} />
              <path d="M32 114c-8-14 8-22 0-36s8-22 0-36" pathLength={1} />
              <path d="M46 118c-8-14 8-22 0-36s8-22 0-36" pathLength={1} />
            </svg>
            <div className="scene-spotlight" aria-hidden="true" />
            {spots.map((spot, index) => {
              const name = categories.find((item) => item.slug === spot.slug)?.name ?? spot.label;
              return (
                <button
                  key={spot.slug}
                  type="button"
                  className={`explorer-pin ${active === spot.slug ? "is-active" : ""}`}
                  style={{
                    left: `${spot.x}%`,
                    top: `${spot.y}%`,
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
        <span className="price-tag">
          {isPriceOnRequest(product) ? "Ask for price" : formatPrice(price)}
        </span>
      </div>
      {isPriceOnRequest(product) ? (
        <Link href={`/product/${product.slug}`} className="card-add">
          View
        </Link>
      ) : (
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
      )}
    </li>
  );
}
