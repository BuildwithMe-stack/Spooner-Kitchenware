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
  },
  {
    id: "tools",
    eyebrow: "Aisle 03 · Knives & tools",
    title: "Sharp edges. Sure grips.",
    text: "Chef knives, boards, whisks, tongs and the small tools every prep station needs.",
    href: "/shop?category=kitchen-tools",
    cta: "Shop kitchen tools",
    media: {
      kind: "image",
      src: "/immersive/tools.webp",
      alt: "Knife block, chopping boards and utensils in steel holders"
    }
  },
  {
    id: "appliances",
    eyebrow: "Aisle 04 · Appliances & storage",
    title: "Counter power, pantry order.",
    text: "Blenders, kettles, toasters, airtight containers and bakeware to finish the kitchen.",
    href: "/shop?category=electrical-appliances",
    cta: "Shop appliances",
    media: {
      kind: "image",
      src: "/immersive/appliances.webp",
      alt: "Blender, kettle, toaster and glass storage containers on a counter"
    }
  }
];
