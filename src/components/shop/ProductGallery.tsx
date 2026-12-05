"use client";

import { useState } from "react";
import RiceBag from "@/components/shop/RiceBag";
import { useWishlist } from "@/providers/WishlistProvider";
import { cn, cloudinaryLoader } from "@/lib/utils";

interface ProductGalleryProps {
  images: string[];
  name: string;
  grain: { light: string; mid: string; dark: string };
  sinhala: string | null;
  slug: string;
}

export default function ProductGallery({
  images,
  name,
  grain,
  sinhala,
  slug,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const { has, toggle } = useWishlist();
  const wishlisted = has(slug);

  const hasImages = images.length > 0;

  return (
    <div className="flex w-full flex-col gap-3 sm:gap-5">
      {/* Main Image Viewport */}
      <div className="relative flex h-[16rem] w-full items-center justify-center overflow-hidden rounded-[1.5rem] border border-husk/10 bg-rice-100 transition-all duration-300 sm:h-[28rem] sm:rounded-[2rem] md:h-[30rem]">
        {/* Wishlist Heart Overlay */}
        <button
          type="button"
          onClick={() => toggle(slug)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={cn(
            "absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full backdrop-blur-md transition-all duration-300 shadow-sm sm:right-6 sm:top-6 sm:h-10 sm:w-10",
            wishlisted
              ? "bg-clay-500/95 text-rice-50 shadow-md scale-105"
              : "bg-black/10 text-rice-50/80 hover:bg-clay-500/80 hover:text-rice-50 hover:scale-105"
          )}
        >
          <svg
            viewBox="0 0 20 20"
            className={cn("h-4 w-4 transition-transform duration-300 sm:h-5 sm:w-5", wishlisted && "scale-110")}
            aria-hidden
          >
            <path
              d="M10 17.5s-7-4.5-7-9a3.5 3.5 0 0 1 7 0 3.5 3.5 0 0 1 7 0c0 4.5-7 9-7 9Z"
              fill={wishlisted ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {hasImages ? (
          <div className="absolute inset-0 h-full w-full">
            {images.map((imgUrl, idx) => {
              const optimizedUrl = cloudinaryLoader({
                src: imgUrl,
                width: 800,
                quality: 85,
              });
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={imgUrl}
                  src={optimizedUrl}
                  alt={`${name}${sinhala ? ` (${sinhala})` : ""} Sri Lankan rice${idx > 0 ? `, product view ${idx + 1}` : ""}`}
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-in-out",
                    idx === activeIndex ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
                  )}
                  fetchPriority={idx === 0 ? "high" : "low"}
                />
              );
            })}
          </div>
        ) : (
          <div className="flex h-full w-auto items-center justify-center p-6 sm:p-14">
            <RiceBag
              id={`detail-${slug}`}
              light={grain.light}
              mid={grain.mid}
              dark={grain.dark}
              sinhala={sinhala}
              className="h-full w-auto"
            />
          </div>
        )}

      </div>

      {/* Gallery Thumbnails — a swipeable rail on mobile */}
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-0.5 pb-0.5 sm:flex-wrap sm:gap-3 sm:overflow-visible sm:px-2">
          {images.map((imgUrl, idx) => {
            const thumbUrl = cloudinaryLoader({
              src: imgUrl,
              width: 120,
              quality: 75,
            });
            return (
              <button
                key={imgUrl}
                type="button"
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
                aria-label={`View ${name} product photo ${idx + 1}`}
                className={cn(
                  "relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 bg-rice-100 transition-all duration-300 hover:scale-105 sm:h-16 sm:w-16 sm:rounded-2xl",
                  idx === activeIndex
                    ? "border-paddy-800 shadow-md scale-105 opacity-100"
                    : "border-husk/10 opacity-70 hover:opacity-100"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbUrl}
                  alt={`${name} Sri Lankan rice thumbnail, product view ${idx + 1}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
