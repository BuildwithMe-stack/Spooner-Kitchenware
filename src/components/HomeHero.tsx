import { BookOpen, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { locationName, whatsAppCatalogueUrl } from "@/lib/data";
import { HeroLineArt } from "./KitchenIcons";

/** Homepage banner: copy, the shop photo, and a "plate" of line-drawn cutlery. */
export function HomeHero() {
  return (
    <section className="home-hero" aria-label="Spooner Kitchenware">
      <div className="home-hero-card">
        <span className="hero-outline-word" aria-hidden="true">
          Spooner
        </span>
        <div className="hero-plate" aria-hidden="true">
          <HeroLineArt className="hero-line-art" />
        </div>
        <div className="home-hero-copy">
          <span className="eyebrow">{locationName} · Nairobi</span>
          <h1>
            {["Every", "kitchen", "starts", "here."].map((word, index) => (
              <span key={word}>
                <span className="hero-word" style={{ ["--w" as string]: index }}>
                  {word}
                </span>{" "}
              </span>
            ))}
          </h1>
          <p>
            Cookware, cutlery, tableware, appliances and restaurant supplies, with same-day
            dispatch in Nairobi.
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
        </div>
        <div className="home-hero-media">
          <span className="hero-float-badge" aria-hidden="true">
            <strong>Same-day</strong> dispatch
          </span>
          <Image
            alt="Shelves of pots, plates and kitchen tools at Spooner Kitchenware"
            src="/images/hero-kitchenware.png"
            fill
            priority
            sizes="(max-width: 880px) 100vw, 50vw"
          />
        </div>
      </div>
      <div className="gingham-band" aria-hidden="true" />
    </section>
  );
}
