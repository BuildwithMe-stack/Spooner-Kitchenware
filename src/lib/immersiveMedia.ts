/**
 * Media shown in the immersive 3D aisle on the homepage.
 *
 * Each stop is one chapter of the scroll story. To use Instagram photos or
 * reels, drop the files into /public/immersive and point `src` at them.
 * Set `kind: "video"` for an .mp4 and give it a `poster` still: the poster is
 * used while the video loads, for reduced motion and if WebGL is unavailable.
 */
export type AisleMedia = {
  kind: "image" | "video";
  src: string;
  /** Still frame for videos; ignored for images. */
  poster?: string;
  alt: string;
};

export type AisleStop = {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  href: string;
  cta: string;
  media: AisleMedia;
};

export const instagramUrl = "https://www.instagram.com/spoonerkitchenware/";

export const aisleStops: AisleStop[] = [
  {
    id: "cookware",
    eyebrow: "Aisle 01 · Cookware",
    title: "Stainless that outlasts the rush.",
    text: "Stock pots, saucepans and nonstick pans for home kitchens and busy restaurant lines.",
    href: "/shop?category=pots-pans",
    cta: "Shop pots & pans",
    media: {
      kind: "image",
      src: "/immersive/cookware.webp",
      alt: "Stainless stock pots, saucepans and frying pans on a dark counter"
    }
  },
  {
    id: "tableware",
    eyebrow: "Aisle 02 · Tableware",
    title: "Set a table people remember.",
    text: "Stoneware plates, bowls, mugs and glassware, sold by the piece or by the case.",
    href: "/shop?category=plates",
    cta: "Shop plates & mugs",
    media: {
      kind: "image",
      src: "/immersive/tableware.webp",
      alt: "Stacked stoneware plates, bowls and mugs on wooden shelves"
    }
  }
];
