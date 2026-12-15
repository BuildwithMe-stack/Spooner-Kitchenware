"use client";

import {
  BookOpen,
  Heart,
  Home,
  MapPin,
  ShoppingCart,
  Store,
  UserRound
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCommerce } from "@/lib/commerce";
import {
  categories,
  locationName,
  phoneNumber,
  whatsAppCatalogueUrl,
  whatsAppUrl
} from "@/lib/data";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop all" },
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/shop?sort=popular", label: "Best sellers" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/contact", label: "Contact" }
];

const tabItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop", icon: Store },
  { href: "/cart", label: "Cart", icon: ShoppingCart },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account", label: "Account", icon: UserRound }
];

const offers = [
  { title: "Same-day dispatch", text: "Nairobi orders placed by 2 PM", href: "/shop" },
  { title: "Order on WhatsApp", text: "Browse the full catalogue", href: whatsAppCatalogueUrl },
  { title: "Pick up in store", text: locationName, href: "/contact" },
  { title: "Easy payment", text: "M-Pesa, card or cash on delivery", href: "/checkout" }
];

function isActive(pathname: string, href: string) {
  if (href.includes("?")) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const { cartCount, wishlistCount } = useCommerce();

  return (
    <>
      <header className="site-header">
        <div className="utility-bar">
          <p>
            <a href={whatsAppCatalogueUrl}>WhatsApp catalogue</a>
            <a href={whatsAppUrl}>Chat {phoneNumber}</a>
          </p>
          <span>
            <MapPin aria-hidden="true" size={13} />
            {locationName}, Nairobi
          </span>
        </div>

        <div className="masthead">
          <SearchBox />
          <Logo compact />
          <div className="masthead-actions">
            <Link className="masthead-signin" href="/login">
              <span>Orders &amp; Sign in</span>
              <UserRound aria-hidden="true" size={20} />
            </Link>
            <Link className="masthead-icon is-place" href="/contact" aria-label="Store location">
              <MapPin aria-hidden="true" size={20} />
            </Link>
            <Link
              className="masthead-icon"
              href="/wishlist"
              aria-label={`Wishlist, ${wishlistCount} items`}
            >
              <Heart aria-hidden="true" size={20} fill="currentColor" />
              <span>{wishlistCount}</span>
            </Link>
            <Link className="masthead-icon" href="/cart" aria-label={`Cart, ${cartCount} items`}>
              <ShoppingCart aria-hidden="true" size={20} />
              <span key={cartCount}>{cartCount}</span>
            </Link>
          </div>
        </div>

        <nav className="text-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              href={item.href}
              key={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <nav className="department-bar" aria-label="Shop by department">
          {categories.map((item) => (
            <Link href={`/shop?category=${item.slug}`} key={item.slug}>
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="offer-strip" aria-label="Store services">
          {offers.map((offer) => (
            <a href={offer.href} key={offer.title}>
              <strong>{offer.title}</strong>
              <span>{offer.text} ›</span>
            </a>
          ))}
        </div>
      </header>

      <nav className="tab-bar" aria-label="Quick navigation">
        {tabItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              href={item.href}
              key={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              <Icon aria-hidden="true" size={20} />
              <span>{item.label}</span>
              {item.href === "/cart" && cartCount > 0 ? (
                <em className="tab-count">{cartCount}</em>
              ) : null}
            </Link>
          );
        })}
        <a href={whatsAppCatalogueUrl}>
          <BookOpen aria-hidden="true" size={20} />
          <span>Catalogue</span>
        </a>
      </nav>
    </>
  );
}
