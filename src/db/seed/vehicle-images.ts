// Official photography is self-hosted in public/images/vehicles/<slug>/ (sources and licences in
// docs/vehicle-image-credits.md). A model with no entry here renders the vector studio art instead.
import type { ImageRef } from "../schema";

export type VehicleImages = {
  heroImage: string | null;
  heroImageMobile: string | null;
  cardImage: string | null;
  exteriorGallery: ImageRef[];
  interiorGallery: ImageRef[];
};

export const vehicleImages: Record<string, VehicleImages> = {};
