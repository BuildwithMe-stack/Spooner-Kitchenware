"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { getProductSuggestions } from "@/lib/data";

export function SearchBox() {
  const [query, setQuery] = useState("");
  const suggestions = useMemo(() => getProductSuggestions(query), [query]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const search = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
    // Full navigation so the shop page re-reads its filters from the URL.
    window.location.assign(`/shop${search}`);
  };

  return (
    <form className="search-shell" role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor="site-search">
        Search products
      </label>
      <input
        id="site-search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="What can we help you find?"
        type="search"
      />
      <button className="search-submit" type="submit" aria-label="Search">
        <Search aria-hidden="true" size={18} />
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
