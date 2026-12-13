"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { categories, getProductSuggestions } from "@/lib/data";

export function SearchBox() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const suggestions = useMemo(() => getProductSuggestions(query), [query]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category !== "all") params.set("category", category);
    const search = params.toString();
    // Full navigation so the shop page re-reads its filters from the URL.
    window.location.assign(`/shop${search ? `?${search}` : ""}`);
  };

  return (
    <form className="search-shell" role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor="site-search-category">
        Search in
      </label>
      <span className="search-category">
        <Search aria-hidden="true" size={16} />
        <select
          id="site-search-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">All items</option>
          {categories.map((item) => (
            <option value={item.slug} key={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
      </span>
      <label className="sr-only" htmlFor="site-search">
        Search products
      </label>
      <input
        id="site-search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search pots, knives, plates and more"
        type="search"
      />
      <button className="search-submit" type="submit">
        Search
      </button>
      {suggestions.length > 0 ? (
        <div className="search-suggestions" role="listbox">
          {suggestions.map((product) => (
            <Link
              href={`/product/${product.slug}`}
              key={product.id}
              onClick={() => setQuery("")}
              role="option"
            >
              <span>{product.name}</span>
              <small>{product.category}</small>
            </Link>
          ))}
        </div>
      ) : null}
    </form>
  );
}
