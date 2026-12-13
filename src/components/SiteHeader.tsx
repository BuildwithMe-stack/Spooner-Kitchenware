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
import { locationName, phoneNumber, whatsAppCatalogueUrl, whatsAppUrl } from "@/lib/data";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/cart", label: "Cart" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/account", label: "Account" },
  { href: "/contact", label: "Contact" }
];

const tabItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Shop", icon: Store },
  { href: "/cart", label: "Cart", icon: ShoppingCart },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account", label: "Account", icon: UserRound }
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const { cartCount } = useCommerce();

  return (
    <>
      <header className="site-header">
        <div className="announce-bar">
          <p>Same-day dispatch in Nairobi on confirmed orders before 2 PM</p>
        </div>
        <div className="member-bar">
          <p>
            <span className="member-bar-lead">Browse everything on WhatsApp, or chat to order.</span>
            <a href={whatsAppCatalogueUrl}>WhatsApp catalogue</a>
            <a href={whatsAppUrl}>Chat {phoneNumber}</a>
          </p>
          <span className="member-bar-place">
            <MapPin aria-hidden="true" size={14} />
            {locationName}, Nairobi
          </span>
        </div>

        <div className="header-main">
          <Logo compact />
          <SearchBox />
          <div className="header-place">
            <span className="header-place-icon" aria-hidden="true">
              <MapPin size={16} />
            </span>
            <span>
              <strong>{locationName}</strong>
              <small>Nairobi delivery</small>
            </span>
          </div>
          <div className="header-actions">
            <Link className="signin-link" href="/login">
              <span className="signin-dot" aria-hidden="true">
                <UserRound size={16} />
              </span>
              <span>Sign in</span>
            </Link>
            <Link className="bag-button" href="/cart" aria-label={`Cart, ${cartCount} items`}>
              <span>Cart</span>
              <span className="bag-count">{cartCount}</span>
            </Link>
          </div>
        </div>

        <nav className="site-nav" aria-label="Main navigation">
          <div className="site-nav-links">
            {navItems.map((item) => (
              <Link
                href={item.href}
                key={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <Link className="site-nav-deals" href="/shop?sort=popular">
            Best sellers
          </Link>
        </nav>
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

