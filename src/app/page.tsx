import { BookOpen, MessageCircle } from "lucide-react";
import Image from "next/image";
import { HomeCatalogue } from "@/components/HomeCatalogue";
import { InstagramFeed } from "@/components/InstagramFeed";
import { KitchenExplorer } from "@/components/KitchenExplorer";
import { phoneNumber, whatsAppCatalogueUrl, whatsAppUrl } from "@/lib/data";

export default function HomePage() {
  return (
    <>
      <section className="feature-hero" aria-labelledby="feature-hero-title">
        <Image
          alt="Shelves of stainless cookware, plates and kitchen tools"
          className="feature-hero-image"
          src="/images/hero-kitchenware.png"
          fill
          priority
          sizes="100vw"
        />
        <h1 id="feature-hero-title">every kitchen starts here</h1>
      </section>

      <p className="feature-intro">
        Cookware, cutlery, tableware, appliances and restaurant supplies,
        <br />
        with same-day dispatch in Nairobi.
      </p>

      <HomeCatalogue />

      <section className="explore-section" aria-label="Shop the kitchen">
        <KitchenExplorer />
      </section>

      <InstagramFeed />

      <section className="order-band" aria-labelledby="order-band-title">
        <div>
          <h2 id="order-band-title">Prefer to order on WhatsApp?</h2>
          <p>Send photos of what you need, or ask for bulk prices.</p>
        </div>
        <div className="hero-actions">
          <a className="primary-button" href={whatsAppCatalogueUrl}>
            <BookOpen aria-hidden="true" size={18} />
            Open WhatsApp catalogue
          </a>
          <a className="secondary-button" href={whatsAppUrl}>
            <MessageCircle aria-hidden="true" size={18} />
            Chat {phoneNumber}
          </a>
        </div>
      </section>
    </>
  );
}
