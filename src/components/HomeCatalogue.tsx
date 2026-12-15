"use client";

import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { categories, products } from "@/lib/data";
import { ProductCard } from "./ProductCard";

const sorters: Record<string, (a: (typeof products)[number], b: (typeof products)[number]) => number> = {
  relevant: () => 0,
  popular: (a, b) => b.reviewCount - a.reviewCount,
  lowest: (a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price),
  highest: (a, b) => (b.salePrice ?? b.price) - (a.salePrice ?? a.price)
};

/** The whole range on the homepage: a filter bar over one product grid. */
export function HomeCatalogue() {
  const [category, setCategory] = useState("all");
  const [inStock, setInStock] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [sort, setSort] = useState("relevant");

  const visible = useMemo(() => {
    const name = categories.find((item) => item.slug === category)?.name;
    return products
      .filter(
        (product) =>
          (category === "all" || product.category === name) &&
          (!inStock || product.stock > 0) &&
          (!onSale || Boolean(product.salePrice))
      )
      .sort(sorters[sort]);
  }, [category, inStock, onSale, sort]);

  const usedCategories = categories.filter((item) =>
    products.some((product) => product.category === item.name)
  );

  return (
    <section className="section catalogue-section" id="catalogue" aria-label="All products">
      <div className="filter-bar">
        <div className="filter-bar-controls">
          <span className="filter-label">
            <SlidersHorizontal aria-hidden="true" size={15} />
            Filters
          </span>
          <button type="button" aria-pressed={inStock} onClick={() => setInStock((value) => !value)}>
            In stock
          </button>
          <button type="button" aria-pressed={onSale} onClick={() => setOnSale((value) => !value)}>
            On sale
          </button>
          <label className="filter-select">
            <span className="sr-only">Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">Category</option>
              {usedCategories.map((item) => (
                <option value={item.slug} key={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="filter-bar-meta">
          <span>{visible.length} items</span>
          <label className="sort-select">
            <span className="sr-only">Sort by</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="relevant">Most relevant</option>
              <option value="popular">Most popular</option>
              <option value="lowest">Price: low to high</option>
              <option value="highest">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      <div className="product-grid catalogue-grid">
        {visible.map((product) => (
          <ProductCard product={product} key={product.id} />
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="empty-results">Nothing matches those filters yet. Try clearing one.</p>
      ) : null}
    </section>
  );
}
