"use client";

import { Camera } from "lucide-react";
import Script from "next/script";
import { useEffect } from "react";
import { instagramHandle, instagramPosts, instagramProfileUrl } from "@/lib/data";

type InstagramWindow = Window & {
  instgrm?: { Embeds: { process: () => void } };
};

function processEmbeds() {
  (window as InstagramWindow).instgrm?.Embeds.process();
}

/**
 * Turns any copied post link into the plain permalink the embed expects:
 * drops tracking parameters and the "/username" Instagram adds to some links.
 */
function permalink(url: string) {
  const match = url.match(/\/(p|reel|tv)\/([\w-]+)/);
  if (match) return `https://www.instagram.com/${match[1]}/${match[2]}/`;
  const clean = url.split("?")[0];
  return clean.endsWith("/") ? clean : `${clean}/`;
}

/**
 * Embedded Instagram posts, using Instagram's official embed:
 * a blockquote per post, turned into an iframe by instagram.com/embed.js.
 */
export function InstagramFeed() {
  const posts = instagramPosts.map(permalink);

  // embed.js only scans the page once when it first loads, so ask it to
  // process again when the homepage is reached by client-side navigation.
  useEffect(() => {
    if (posts.length) processEmbeds();
  }, [posts.length]);

  return (
    <section className="section instagram-section reveal" aria-labelledby="instagram-title">
      <div className="instagram-heading">
        <p className="eyebrow">@{instagramHandle}</p>
        <h2 id="instagram-title">Follow us on Instagram</h2>
        <p>New stock, kitchen setups and offers, straight from the shop floor.</p>
      </div>

      {posts.length ? (
        <>
          <div className="instagram-grid">
            {posts.map((url) => (
              <div className="instagram-post" key={url}>
                <blockquote
                  className="instagram-media"
                  data-instgrm-permalink={`${url}?utm_source=ig_embed`}
                  data-instgrm-version="14"
                >
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    View this post on Instagram
                  </a>
                </blockquote>
              </div>
            ))}
          </div>
          <Script src="https://www.instagram.com/embed.js" strategy="lazyOnload" onLoad={processEmbeds} />
        </>
      ) : (
        <div className="instagram-grid" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <a className="instagram-placeholder" href={instagramProfileUrl} key={item} tabIndex={-1}>
              <Camera size={28} />
              <span>Instagram post</span>
            </a>
          ))}
        </div>
      )}

      <div className="instagram-actions">
        <a className="secondary-button" href={instagramProfileUrl} target="_blank" rel="noopener noreferrer">
          <Camera aria-hidden="true" size={18} />
          Follow @{instagramHandle}
        </a>
      </div>
    </section>
  );
}
