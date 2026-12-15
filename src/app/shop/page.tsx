import { CategoryGrid } from "@/components/CategoryGrid";
import { ShopProductGrid } from "@/components/ShopProductGrid";

export default function ShopPage() {
  return (
    <>
      <section className="page-hero shop-hero">
        <h1>shop all kitchenware</h1>
        <p>
          Cookware, cutlery, tableware, appliances, storage and restaurant supplies,
          all in one place.
        </p>
      </section>
      <section className="section shop-departments" id="categories" aria-label="Departments">
        <CategoryGrid />
      </section>
      <section className="section">
        <ShopProductGrid />
      </section>
    </>
  );
}
