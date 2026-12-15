import Image from "next/image";
import Link from "next/link";

/*
 * The header and footer show the SK monogram on its own (logo-mark.png), since the
 * name is written beside it; logo-round.png is the full logo with the wording.
 * Both are 512px PNGs served as they are, so they stay sharp on high-density screens.
 */
export function Logo({ compact = false }: { compact?: boolean }) {
  const size = compact ? 60 : 84;
  return (
    <Link className="logo-link" href="/" aria-label="Spooner Kitchenware home">
      <Image
        src="/logo-mark.png"
        alt="Spooner Kitchenware"
        width={size}
        height={size}
        unoptimized
        priority
      />
      <span>
        <strong>Spooner</strong>
        <small>Kitchenware</small>
      </span>
    </Link>
  );
}
