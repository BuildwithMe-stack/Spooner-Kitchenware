import { BookOpen, MapPin, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { HomeCatalogue } from "@/components/HomeCatalogue";
import { KitchenExplorer } from "@/components/KitchenExplorer";
import { CategoryIcon } from "@/components/KitchenIcons";
import { locationName, phoneNumber, whatsAppCatalogueUrl, whatsAppUrl } from "@/lib/data";

const promises = [
  { icon: Truck, title: "Same-day dispatch", text: "Order by 2 PM in Nairobi" },
  { icon: MessageCircle, title: "Order on WhatsApp", text: phoneNumber },
  { icon: MapPin, title: "Pick up in store", text: locationName },
  { icon: ShieldCheck, title: "Easy payment", text: "M-Pesa, card or cash" }
];

const marquee = [
  { word: "Cook", icon: "pots-pans" },
  { word: "Slice", icon: "knives" },
  { word: "Serve", icon: "plates" },
  { word: "Pour", icon: "cups-mugs" },
  { word: "Bake", icon: "baking" },
  { word: "Store", icon: "storage" }
];

export default function HomePage() {
  return (
    <>
      <KitchenExplorer />

      <section className="promise-strip reveal" aria-label="Why shop with Spooner">
        {promises.map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={item.title} style={{ ["--i" as string]: index }}>
              <Icon aria-hidden="true" size={20} />
              <span>
                <strong>{item.title}</strong>
                <small>{item.text}</small>
              </span>
            </div>
          );
        })}
      </section>

      <div className="word-marquee" aria-hidden="true">
        {[0, 1].map((copy) => (
          <div key={copy}>
            {marquee.map((item) => (
              <span key={item.word}>
                <CategoryIcon slug={item.icon} size={34} />
                {item.word}
              </span>
            ))}
          </div>
        ))}
      </div>

      <HomeCatalogue />

      <section className="order-band reveal" aria-labelledby="order-band-title">
        <div>
          <span className="eyebrow">Prefer to chat?</span>
          <h2 id="order-band-title">Send us your list on WhatsApp.</h2>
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
