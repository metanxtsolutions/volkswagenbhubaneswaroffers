import Image from "next/image";
import type { Vehicle } from "@/db/schema";
import { cn } from "@/lib/utils";
import { CarArt } from "./car-art";

type Props = {
  vehicle: Pick<Vehicle, "name" | "silhouette" | "accentColor" | "isElectric">;
  src?: string | null;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  artClassName?: string;
  tone?: "light" | "dark" | "ev" | "none";
  /** "contain" shows a transparent cut-out whole on the studio backdrop; "cover" fills the box with a photo. */
  fit?: "cover" | "contain";
};

const BACKDROPS = { none: "", dark: "studio-dark", ev: "studio-ev", light: "studio-bg" } as const;

/** Official photo when one has been uploaded, otherwise the vector studio render. */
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
}: Props) {
  if (src && fit === "cover") {
    return (
      <div className={cn("relative overflow-hidden", className)}>
        <Image src={src} alt={alt ?? vehicle.name} fill sizes={sizes} priority={priority} className="object-cover" quality={85} />
      </div>
    );
  }
  if (src) {
    return (
      <div className={cn("relative overflow-hidden", BACKDROPS[tone], className)}>
        <div className={cn("absolute inset-[7%] bottom-[6%]", artClassName)}>
          <Image src={src} alt={alt ?? vehicle.name} fill sizes={sizes} priority={priority} className="object-contain object-bottom drop-shadow-[0_18px_18px_rgba(10,15,26,0.18)]" quality={90} />
        </div>
      </div>
    );
  }
  return (
    <div className={cn("relative flex items-end justify-center overflow-hidden", BACKDROPS[tone], className)}>
      <CarArt
        silhouette={vehicle.silhouette}
        accent={vehicle.accentColor}
        electric={vehicle.isElectric}
        title={alt ?? `${vehicle.name} illustration`}
        className={cn("relative z-[1] w-[84%] max-h-[82%] -translate-y-[6%]", artClassName)}
      />
    </div>
  );
}
