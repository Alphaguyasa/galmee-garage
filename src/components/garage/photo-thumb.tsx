import { ImageOff } from "lucide-react";

/** One photo of a car, opening full size; a plain note when its link could not be made. */
export function PhotoThumb({ url, alt, noLink }: { url: string | null; alt: string; noLink: string }) {
  if (!url)
    return (
      <p className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md border bg-muted p-2 text-center text-sm text-muted-foreground">
        <ImageOff className="size-5" aria-hidden />
        {noLink}
      </p>
    );
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-md border">
      {/* eslint-disable-next-line @next/next/no-img-element -- private file behind a short-lived link */}
      <img src={url} alt={alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
    </a>
  );
}
