import { BookOpen, MapPin, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { HomeCatalogue } from "@/components/HomeCatalogue";
import { HomeHero } from "@/components/HomeHero";
import { locationName, phoneNumber, whatsAppCatalogueUrl, whatsAppUrl } from "@/lib/data";

const promises = [
  { icon: Truck, title: "Same-day dispatch", text: "Nairobi orders confirmed before 2 PM" },
  { icon: MessageCircle, title: "Order on WhatsApp", text: `Chat or call ${phoneNumber}` },
  { icon: MapPin, title: "Pick up in store", text: locationName },
  { icon: ShieldCheck, title: "Secure checkout", text: "M-Pesa, card or cash on delivery" }
];

export default function HomePage() {
  return (
    <>
      <HomeHero />

      <section className="promise-strip" aria-label="Why shop with Spooner">
        {promises.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title}>
              <Icon aria-hidden="true" size={20} />
              <span>
                <strong>{item.title}</strong>
                <small>{item.text}</small>
              </span>
            </div>
          );
        })}
      </section>

      <HomeCatalogue />

      <section className="order-band" aria-labelledby="order-band-title">
        <div>
          <span className="eyebrow">Prefer to chat?</span>
          <h2 id="order-band-title">Send us your list on WhatsApp.</h2>
          <p>
            Browse the WhatsApp catalogue, send photos of what you need, or ask for bulk prices
            for a restaurant or event.
          </p>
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
