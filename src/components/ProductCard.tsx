"use client";

import { Check, Heart, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCommerce } from "@/lib/commerce";
import { formatPrice, whatsAppUrl, type Product } from "@/lib/data";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, isWishlisted, toggleWishlist } = useCommerce();
  const price = product.salePrice ?? product.price;
  const [added, setAdded] = useState(false);
  const [heartPop, setHeartPop] = useState(0);

  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1400);
    return () => window.clearTimeout(id);
  }, [added]);

  return (
    <article className="product-card">
      <Link className="product-image-link" href={`/product/${product.slug}`}>
        {product.badge ? <span className="product-badge">{product.badge}</span> : null}
        <Image
          alt={product.name}
          className="product-image"
          src={product.image}
          width={520}
          height={520}
          sizes="(max-width: 720px) 50vw, (max-width: 1100px) 33vw, 260px"
        />
      </Link>
      <button
        className={`card-heart ${isWishlisted(product.id) ? "is-active" : ""}`}
        type="button"
        aria-label={`${isWishlisted(product.id) ? "Remove" : "Add"} ${product.name} ${isWishlisted(product.id) ? "from" : "to"} wishlist`}
        aria-pressed={isWishlisted(product.id)}
        onClick={() => {
          toggleWishlist(product.id);
          setHeartPop((value) => value + 1);
        }}
        data-pop={heartPop ? heartPop % 2 : undefined}
      >
        <Heart aria-hidden="true" size={16} fill={isWishlisted(product.id) ? "currentColor" : "none"} />
      </button>
      <div className="product-card-body">
        <span className="card-eyebrow">{product.category}</span>
        <Link href={`/product/${product.slug}`}>
          <h3>{product.name}</h3>
        </Link>
        <small className={`stock-label ${product.stock < 10 ? "is-low" : ""}`}>
          {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
        </small>
        <div className="card-buy">
          <div className="price-row">
            <strong className="price-tag">{formatPrice(price)}</strong>
            {product.salePrice ? <span>{formatPrice(product.price)}</span> : null}
          </div>
          <button
            className={`card-add ${added ? "is-added" : ""}`}
            type="button"
            onClick={() => {
              addToCart(product.id);
              setAdded(true);
            }}
            disabled={product.stock <= 0}
            aria-live="polite"
          >
            {added ? <Check aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={16} />}
            {added ? "Added" : "Add"}
          </button>
        </div>
        <a
          className="card-whatsapp"
          href={`${whatsAppUrl}?text=${encodeURIComponent(`Hi Spooner, I'd like to order: ${product.name} (${product.sku})`)}`}
        >
          Order on WhatsApp
        </a>
      </div>
    </article>
  );
}
