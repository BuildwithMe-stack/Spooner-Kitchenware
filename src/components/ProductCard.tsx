"use client";

import { Check, Heart, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCommerce } from "@/lib/commerce";
import { formatPrice, isPriceOnRequest, whatsAppUrl, type Product } from "@/lib/data";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, isWishlisted, toggleWishlist } = useCommerce();
  const price = product.salePrice ?? product.price;
  const wished = isWishlisted(product.id);
  const onRequest = isPriceOnRequest(product);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const id = window.setTimeout(() => setAdded(false), 1400);
    return () => window.clearTimeout(id);
  }, [added]);

  return (
    <article className="product-card">
      <div className="product-tile">
        <Link className="product-image-link" href={`/product/${product.slug}`}>
          <Image
            alt={product.name}
            className="product-image"
            src={product.image}
            width={520}
            height={520}
            sizes="(max-width: 720px) 50vw, (max-width: 1100px) 33vw, 280px"
          />
        </Link>
        {product.badge ? <span className="product-badge">{product.badge}</span> : null}
        {onRequest ? null : (
        <button
          className={`tile-add ${added ? "is-added" : ""}`}
          type="button"
          aria-label={added ? `${product.name} added to cart` : `Add ${product.name} to cart`}
          onClick={() => {
            addToCart(product.id);
            setAdded(true);
          }}
          disabled={product.stock <= 0}
        >
          {added ? <Check aria-hidden="true" size={16} /> : <Plus aria-hidden="true" size={18} />}
        </button>
        )}
      </div>
      <div className="product-card-body">
        <div className="card-title-row">
          <Link href={`/product/${product.slug}`}>
            <h3>{product.name}</h3>
          </Link>
          <button
            className={`card-heart ${wished ? "is-active" : ""}`}
            type="button"
            aria-label={`${wished ? "Remove" : "Add"} ${product.name} ${wished ? "from" : "to"} wishlist`}
            aria-pressed={wished}
            onClick={() => toggleWishlist(product.id)}
          >
            <Heart aria-hidden="true" size={16} fill={wished ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="price-row">
          <strong className="price-tag">{onRequest ? "Ask for price" : formatPrice(price)}</strong>
          {product.salePrice ? <s>{formatPrice(product.price)}</s> : null}
        </div>
        <small className={`stock-label ${!onRequest && product.stock < 10 ? "is-low" : ""}`}>
          {onRequest
            ? "Available to order"
            : product.stock <= 0
            ? "Out of stock"
            : product.stock < 10
              ? `Only ${product.stock} left`
              : "In stock"}
        </small>
        <a
          className="card-whatsapp"
          href={`${whatsAppUrl}?text=${encodeURIComponent(onRequest
              ? `Hi Spooner, what is the price of: ${product.name} (${product.sku})?`
              : `Hi Spooner, I'd like to order: ${product.name} (${product.sku})`)}`}
        >
          Order on WhatsApp
        </a>
      </div>
    </article>
  );
}
