"use client";

import { useMemo, useState } from "react";
import { categories, products } from "@/lib/data";
import { CategoryIcon } from "./KitchenIcons";
import { ProductCard } from "./ProductCard";

/** The whole range on the homepage: category pills over one product grid. */
export function HomeCatalogue() {
  const [category, setCategory] = useState("all");
  const [hideOut, setHideOut] = useState(false);

  const visible = useMemo(() => {
    const name = categories.find((item) => item.slug === category)?.name;
    return products.filter(
      (product) => (category === "all" || product.category === name) && (!hideOut || product.stock > 0)
    );
  }, [category, hideOut]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) map.set(product.category, (map.get(product.category) ?? 0) + 1);
    return map;
  }, []);

  const pills = [
    { slug: "all", name: "All", count: products.length },
    ...categories
      .map((item) => ({ slug: item.slug, name: item.name, count: counts.get(item.name) ?? 0 }))
      .filter((item) => item.count > 0)
  ];

  return (
    <section className="section catalogue-section" id="catalogue" aria-labelledby="catalogue-title">
      <div className="section-heading reveal">
        <div>
          <span className="eyebrow">The full range</span>
          <h2 id="catalogue-title">Shop by kitchen need</h2>
          <p>Pick a category, then add to cart or order on WhatsApp.</p>
        </div>
      </div>

      <div className="category-pills" role="group" aria-label="Filter by category">
        {pills.map((item) => (
          <button
            key={item.slug}
            type="button"
            aria-pressed={category === item.slug}
            onClick={() => setCategory(item.slug)}
          >
            <CategoryIcon slug={item.slug} size={18} />
            {item.name}
          </button>
        ))}
      </div>

      <div className="catalogue-toolbar">
        <span>
          <strong>{visible.length} products</strong>
        </span>
        <label className="switch">
          <input
            type="checkbox"
            checked={hideOut}
            onChange={(event) => setHideOut(event.target.checked)}
          />
          <span>Hide out of stock</span>
        </label>
      </div>

      {/* Re-keyed on filter change so the cards replay their entrance. */}
      <div className="product-grid catalogue-grid" key={`${category}-${hideOut}`}>
        {visible.map((product, index) => (
          <div className="card-enter" style={{ ["--i" as string]: index }} key={product.id}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}
