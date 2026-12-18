// Vehicle photography is self-hosted in public/images/vehicles/<slug>/. Sources, photographers and licences are listed in
// docs/vehicle-image-credits.md and public/images/vehicles/SOURCES.md, and must stay credited wherever the photos are shown.
// Only the card image is a photo for now: hero banners and galleries stay empty so the studio render is used there until the
// dealer media kit arrives. A model with no entry here renders the vector studio art everywhere.
import type { ImageRef } from "../schema";

export type VehicleImages = {
  heroImage: string | null;
  heroImageMobile: string | null;
  cardImage: string | null;
  exteriorGallery: ImageRef[];
  interiorGallery: ImageRef[];
};

const cardOnly = (slug: string): VehicleImages => ({
  heroImage: null,
  heroImageMobile: null,
  cardImage: `/images/vehicles/${slug}/cutout.webp`,
  exteriorGallery: [],
  interiorGallery: [],
});

export const vehicleImages: Record<string, VehicleImages> = {
  "volkswagen-taigun": cardOnly("volkswagen-taigun"),
  "volkswagen-virtus": cardOnly("volkswagen-virtus"),
  "volkswagen-tayron-r-line": cardOnly("volkswagen-tayron-r-line"),
  "volkswagen-tiguan-r-line": cardOnly("volkswagen-tiguan-r-line"),
  "volkswagen-golf-gti": cardOnly("volkswagen-golf-gti"),
};
