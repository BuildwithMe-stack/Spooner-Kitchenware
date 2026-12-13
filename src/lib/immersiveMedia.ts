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

/**
 * Product stops along the aisle, between the pot reveal and the logo.
 * Left empty for a short entry. Add one to bring a stop back, e.g.
 *
 *   {
 *     id: "cookware",
 *     eyebrow: "Aisle 01 · Cookware",
 *     title: "Stainless that outlasts the rush.",
 *     text: "Stock pots, saucepans and nonstick pans for every kitchen.",
 *     href: "/shop?category=pots-pans",
 *     cta: "Shop pots & pans",
 *     media: { kind: "image", src: "/immersive/cookware.webp", alt: "Stainless cookware" }
 *   }
 */
export const aisleStops: AisleStop[] = [];
