import Image from "next/image";
import type { Vehicle } from "@/db/schema";
import { cn } from "@/lib/utils";
import { CarArt, CarArtWithReflection } from "./car-art";

type Props = {
  vehicle: Pick<Vehicle, "name" | "silhouette" | "accentColor"> & Partial<Pick<Vehicle, "isElectric">>;
  src?: string | null;
  alt?: string;
  sizes?: string;
  /** Above-the-fold image: fetched eagerly with high priority. */
  priority?: boolean;
  className?: string;
  artClassName?: string;
  /** Backdrop: light studio (default), dark Volkswagen blue studio, or none. "ev" is an older name for dark. */
  tone?: "light" | "dark" | "ev" | "none";
  /** "contain" shows a cut-out whole on the studio backdrop; "cover" fills the box with a photo. */
  fit?: "cover" | "contain";
  /** Faint floor reflection under the illustration, for large stage slots. */
  reflection?: boolean;
};

const BACKDROPS = { none: "", dark: "stage-dark", ev: "stage-dark", light: "stage" } as const;

/**
 * Official photo when one has been uploaded, otherwise the vector studio render in the model's paint colour.
 * The caller sets the box size (an aspect ratio class), so nothing shifts when the image arrives.
 */
export function VehicleImage({
  vehicle,
  src,
  alt,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority,
  className,
  artClassName,
  tone = "light",
  fit = "cover",
  reflection = false,
}: Props) {
  const eager = priority ? ({ loading: "eager", fetchPriority: "high" } as const) : {};
  if (src && fit === "cover") {
    return (
      <div className={cn("relative overflow-hidden bg-mist", className)}>
        <Image src={src} alt={alt ?? vehicle.name} fill sizes={sizes} {...eager} className={cn("object-cover", artClassName)} quality={85} />
      </div>
    );
  }
  if (src) {
    return (
      <div className={cn("relative overflow-hidden", BACKDROPS[tone], className)}>
        <div className={cn("absolute inset-[6%] bottom-[8%]", artClassName)}>
          <Image src={src} alt={alt ?? vehicle.name} fill sizes={sizes} {...eager} className="object-contain object-bottom" quality={90} />
        </div>
      </div>
    );
  }
  const title = alt ?? `${vehicle.name} illustration`;
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden", BACKDROPS[tone], className)}>
      {reflection ? (
        <CarArtWithReflection silhouette={vehicle.silhouette} accent={vehicle.accentColor} title={title} className={cn("aspect-[12/5] w-[86%]", artClassName)} />
      ) : (
        <CarArt silhouette={vehicle.silhouette} accent={vehicle.accentColor} title={title} className={cn("relative w-[86%] max-h-[86%] translate-y-[6%]", artClassName)} />
      )}
    </div>
  );
}
