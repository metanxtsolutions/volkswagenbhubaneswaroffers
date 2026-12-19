// Vehicle photography is self-hosted in public/images/vehicles/<slug>/. Official images were downloaded unchanged from
// the published Volkswagen India model pages on volkswagen.co.in (18 Dec 2026), then resized to WebP; card-oem.webp is a cut-out
// made from one of them. The Tiguan R-Line has no page on volkswagen.co.in, so it keeps a freely licensed Wikimedia photo:
// see docs/vehicle-image-credits.md and public/images/vehicles/SOURCES.md. A model with no entry renders the vector studio art.
import type { ImageRef } from "../schema";

export type VehicleImages = {
  heroImage: string | null;
  heroImageMobile: string | null;
  cardImage: string | null;
  exteriorGallery: ImageRef[];
  interiorGallery: ImageRef[];
};

export const vehicleImages: Record<string, VehicleImages> = {
  "volkswagen-taigun": {
    "heroImage": "/images/vehicles/volkswagen-taigun/hero.webp",
    "heroImageMobile": "/images/vehicles/volkswagen-taigun/hero-mobile.webp",
    "cardImage": "/images/vehicles/volkswagen-taigun/card-oem.webp",
    "exteriorGallery": [
      {
        "src": "/images/vehicles/volkswagen-taigun/exterior-1.webp",
        "alt": "Volkswagen Taigun, front three-quarter view on a forest road"
      },
      {
        "src": "/images/vehicles/volkswagen-taigun/exterior-2.webp",
        "alt": "Volkswagen Taigun, rear three-quarter view"
      },
      {
        "src": "/images/vehicles/volkswagen-taigun/exterior-3.webp",
        "alt": "Volkswagen Taigun, front close-up with LED headlamps"
      },
      {
        "src": "/images/vehicles/volkswagen-taigun/exterior-4.webp",
        "alt": "Volkswagen Taigun, front grille and illuminated logo"
      }
    ],
    "interiorGallery": [
      {
        "src": "/images/vehicles/volkswagen-taigun/interior-1.webp",
        "alt": "Volkswagen Taigun, dashboard and touchscreen"
      },
      {
        "src": "/images/vehicles/volkswagen-taigun/interior-2.webp",
        "alt": "Volkswagen Taigun, front seats"
      },
      {
        "src": "/images/vehicles/volkswagen-taigun/interior-3.webp",
        "alt": "Volkswagen Taigun, electric sunroof"
      }
    ]
  },
  "volkswagen-virtus": {
    "heroImage": "/images/vehicles/volkswagen-virtus/hero.webp",
    "heroImageMobile": "/images/vehicles/volkswagen-virtus/hero-mobile.webp",
    "cardImage": "/images/vehicles/volkswagen-virtus/card-oem.webp",
    "exteriorGallery": [
      {
        "src": "/images/vehicles/volkswagen-virtus/exterior-1.webp",
        "alt": "Volkswagen Virtus, front three-quarter view on track"
      },
      {
        "src": "/images/vehicles/volkswagen-virtus/exterior-2.webp",
        "alt": "Volkswagen Virtus, front view in motion"
      },
      {
        "src": "/images/vehicles/volkswagen-virtus/exterior-3.webp",
        "alt": "Volkswagen Virtus, GT front view in motion"
      },
      {
        "src": "/images/vehicles/volkswagen-virtus/exterior-4.webp",
        "alt": "Volkswagen Virtus, LED headlamp close-up"
      }
    ],
    "interiorGallery": [
      {
        "src": "/images/vehicles/volkswagen-virtus/interior-1.webp",
        "alt": "Volkswagen Virtus, dashboard and touchscreen"
      },
      {
        "src": "/images/vehicles/volkswagen-virtus/interior-2.webp",
        "alt": "Volkswagen Virtus, front seats"
      }
    ]
  },
  "volkswagen-tayron-r-line": {
    "heroImage": "/images/vehicles/volkswagen-tayron-r-line/hero.webp",
    "heroImageMobile": "/images/vehicles/volkswagen-tayron-r-line/hero-mobile.webp",
    "cardImage": "/images/vehicles/volkswagen-tayron-r-line/card-oem.webp",
    "exteriorGallery": [
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/exterior-1.webp",
        "alt": "Volkswagen Tayron R-Line, front three-quarter view"
      },
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/exterior-2.webp",
        "alt": "Volkswagen Tayron R-Line, alloy wheel"
      },
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/exterior-3.webp",
        "alt": "Volkswagen Tayron R-Line, rear LED tail lamps"
      },
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/exterior-4.webp",
        "alt": "Volkswagen Tayron R-Line, 4MOTION badge"
      }
    ],
    "interiorGallery": [
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/interior-1.webp",
        "alt": "Volkswagen Tayron R-Line, ambient lighting"
      },
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/interior-2.webp",
        "alt": "Volkswagen Tayron R-Line, front seats"
      },
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/interior-3.webp",
        "alt": "Volkswagen Tayron R-Line, panoramic sunroof"
      },
      {
        "src": "/images/vehicles/volkswagen-tayron-r-line/interior-4.webp",
        "alt": "Volkswagen Tayron R-Line, infotainment screen"
      }
    ]
  },
  "volkswagen-golf-gti": {
    "heroImage": "/images/vehicles/volkswagen-golf-gti/hero.webp",
    "heroImageMobile": "/images/vehicles/volkswagen-golf-gti/hero-mobile.webp",
    "cardImage": "/images/vehicles/volkswagen-golf-gti/card-oem.webp",
    "exteriorGallery": [
      {
        "src": "/images/vehicles/volkswagen-golf-gti/exterior-1.webp",
        "alt": "Volkswagen Golf GTI, front three-quarter view on track"
      },
      {
        "src": "/images/vehicles/volkswagen-golf-gti/exterior-2.webp",
        "alt": "Volkswagen Golf GTI, rear three-quarter view at sunset"
      },
      {
        "src": "/images/vehicles/volkswagen-golf-gti/exterior-3.webp",
        "alt": "Volkswagen Golf GTI, rear view"
      },
      {
        "src": "/images/vehicles/volkswagen-golf-gti/exterior-4.webp",
        "alt": "Volkswagen Golf GTI, front view with matrix LED lights"
      }
    ],
    "interiorGallery": [
      {
        "src": "/images/vehicles/volkswagen-golf-gti/interior-1.webp",
        "alt": "Volkswagen Golf GTI, GTI steering wheel"
      },
      {
        "src": "/images/vehicles/volkswagen-golf-gti/interior-2.webp",
        "alt": "Volkswagen Golf GTI, infotainment screen"
      }
    ]
  },
  "volkswagen-tiguan-r-line": {
    heroImage: null,
    heroImageMobile: null,
    cardImage: "/images/vehicles/volkswagen-tiguan-r-line/cutout.webp",
    exteriorGallery: [],
    interiorGallery: [],
  },
};

/** Card images the seed has shipped before. Rows still on one of these are moved to the current images on the next seed. */
export const previousSeedCardImages = (slug: string) => [`/images/vehicles/${slug}/card.webp`, `/images/vehicles/${slug}/cutout.webp`];
