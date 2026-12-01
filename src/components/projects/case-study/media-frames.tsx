import Image from "next/image";
import type { ReactNode } from "react";
import type { MediaAsset } from "@/content";
import { cn } from "@/lib/utils";
import { mediaLabel } from "./edition";

/**
 * Honesty tag for any asset: "Live capture · host · date" for real screenshots, "Illustration"
 * for generated artwork and for the illustrative `ProjectVisual` fallback.
 */
export function MediaTag({
  asset,
  illustration = false,
  className,
}: {
  asset?: MediaAsset;
  /** Force "Illustration" (used when the frame shows a `ProjectVisual`). */
  illustration?: boolean;
  className?: string;
}) {
  const live = asset?.kind === "screenshot" && !illustration;
  const text = asset && !illustration ? mediaLabel(asset) : "Illustration";
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-full border border-hairline bg-background/70 px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground backdrop-blur-md",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-1.5 shrink-0 rounded-full", live ? "bg-success" : "border border-dashed border-muted-foreground")}
      />
      <span className="truncate">{text}</span>
    </span>
  );
}

/** Image inside a frame, cropped from the top (interfaces read top-down). */
export function FramedImage({
  asset,
  sizes,
  preload = false,
  className,
}: {
  asset: MediaAsset;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      fill
      sizes={sizes}
      preload={preload}
      placeholder={asset.blurDataURL ? "blur" : "empty"}
      blurDataURL={asset.blurDataURL}
      className={cn("object-cover object-top", className)}
    />
  );
}

/**
 * CSS laptop: brushed-metal lid with camera, 16:10 screen, and a hinged base with a notch.
 * Content is either a screenshot (`asset`) or any node (`children`, e.g. a `ProjectVisual`).
 */
export function LaptopFrame({
  asset,
  children,
  sizes = "(min-width: 1024px) 45vw, 92vw",
  preload,
  className,
  tag = true,
}: {
  asset?: MediaAsset;
  children?: ReactNode;
  sizes?: string;
  preload?: boolean;
  className?: string;
  tag?: boolean;
}) {
  return (
    <figure className={cn("relative", className)}>
      <div className="mat-brushed relative rounded-t-[1.1rem] rounded-b-[0.3rem] p-[1.6%] pb-[2.2%] shadow-[0_40px_120px_-40px_rgb(0_0_0/0.8)]">
        <span aria-hidden className="absolute left-1/2 top-[0.55%] size-1 -translate-x-1/2 rounded-full bg-foreground/25" />
        <div className="relative aspect-[16/10] overflow-hidden rounded-[0.35rem] bg-background">
          {asset ? <FramedImage asset={asset} sizes={sizes} preload={preload} /> : children}
          {/* Glass reflection. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/0.06)_0%,transparent_38%)]"
          />
        </div>
      </div>
      <div aria-hidden className="relative mx-[-6%] h-[0.9rem] rounded-b-[1.1rem] rounded-t-[0.2rem] border border-hairline bg-[linear-gradient(180deg,var(--silver),color-mix(in_oklab,var(--silver)_40%,var(--background)))] opacity-80">
        <span className="absolute left-1/2 top-0 h-[0.3rem] w-[16%] -translate-x-1/2 rounded-b-md bg-background/50" />
      </div>
      {tag ? (
        <figcaption className="mt-4 flex justify-center">
          <MediaTag asset={asset} illustration={!asset} />
        </figcaption>
      ) : null}
    </figure>
  );
}

/** CSS phone: rounded metal shell, dynamic-island pill, 9:19.5 screen. */
export function PhoneFrame({
  asset,
  children,
  sizes = "(min-width: 1024px) 16vw, 45vw",
  className,
  tag = false,
}: {
  asset?: MediaAsset;
  children?: ReactNode;
  sizes?: string;
  className?: string;
  tag?: boolean;
}) {
  return (
    <figure className={cn("relative", className)}>
      <div className="mat-brushed relative rounded-[2.2rem] p-[5%] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.85)]">
        <div className="relative aspect-[9/19.5] overflow-hidden rounded-[1.7rem] bg-background">
          {asset ? <FramedImage asset={asset} sizes={sizes} /> : children}
          <span aria-hidden className="absolute left-1/2 top-[2.2%] h-[3.2%] w-[32%] -translate-x-1/2 rounded-full bg-black/90" />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgb(255_255_255/0.07)_0%,transparent_40%)]"
          />
        </div>
      </div>
      {tag ? (
        <figcaption className="mt-3 flex justify-center">
          <MediaTag asset={asset} illustration={!asset} />
        </figcaption>
      ) : null}
    </figure>
  );
}
