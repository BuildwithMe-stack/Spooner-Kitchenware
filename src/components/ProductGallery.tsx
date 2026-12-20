"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductGallery({ name, images }: { name: string; images: string[] }) {
  const [current, setCurrent] = useState(0);

  return (
    <div className="product-gallery">
      <Image
        alt={name}
        className="product-main-image"
        src={images[current]}
        width={760}
        height={760}
        priority
      />
      {images.length > 1 ? (
        <div className="gallery-thumbs">
          {images.map((image, index) => (
            <button
              type="button"
              key={image}
              className={index === current ? "is-active" : ""}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={index === current}
              onClick={() => setCurrent(index)}
            >
              <Image alt="" src={image} width={110} height={110} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
