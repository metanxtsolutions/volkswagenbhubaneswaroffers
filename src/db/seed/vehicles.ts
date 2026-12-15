import { VERIFIED_ON, type SeedVehicle } from "./types";

/**
 * The Volkswagen India range sold by Volkswagen Bhubaneswar. Figures come from each model's page on volkswagen.co.in
 * (see `sourceUrl`), researched in September 2026, and must be re-verified against the current price list before
 * launch (Admin → Vehicles shows the verified date). Fields the official page does not state are left empty.
 */
export const vehicles: SeedVehicle[] = [
  {
    "slug": "volkswagen-taigun",
    "name": "Volkswagen Taigun",
    "shortName": "Taigun",
    "tagline": "Welcome to driving",
    "shortDescription": "The 5 star Global NCAP SUV, built on the India specific MQB A0 IN platform",
    "overview": "The Taigun is the Volkswagen most families in Odisha start with. German engineering, a 5 star Global NCAP score and a turbo petrol engine that makes a daily commute genuinely enjoyable.\n\nTwo turbocharged TSI petrol engines, both built for Indian conditions. The 1.0 TSI is the sensible choice for daily use inside Bhubaneswar, while the 1.5 TSI EVO with the 7 speed DSG turns NH 16 into the best part of your week.\n\nThe Taigun scored a full 5 stars in Global NCAP for adult and child occupant protection. That comes from the structure itself: a laser welded, high strength steel body shell designed to hold its shape.\n\n188 mm of ground clearance, suspension tuned for broken surfaces, and a cabin sealed against dust and noise. Owners driving to Puri, Konark or Similipal tell us the same thing: the car stays composed where others get busy.",
    "category": "suv",
    "bodyType": "Compact SUV",
    "silhouette": "compact-suv",
    "accentColor": "#2f6bb5",
    "fuelTypes": [
      "Petrol"
    ],
    "transmissions": [
      "Manual",
      "Automatic",
      "DSG"
    ],
    "seating": "5",
    "isElectric": false,
    "designLines": [
      "Performance Line"
    ],
    "seatingOptions": [],
    "isCbu": false,
    "startingPrice": 1099900,
    "priceLabel": "Starting from",
    "priceNote": "Ex-showroom price as published by Volkswagen India. Confirm the current price and the running scheme with our team.",
    "priceSourceUrl": "https://www.volkswagen.co.in/en/models/taigun.html",
    "priceVerifiedAt": VERIFIED_ON,
    "highlights": [
      "5 star Global NCAP rating for both adult and child occupants",
      "1.5 TSI EVO with active cylinder technology and 7 speed DSG on GT trims",
      "Six airbags, ESC, hill hold and multi collision braking as standard",
      "10 inch touchscreen with wireless App Connect and Volkswagen Connect"
    ],
    "keyFeatures": [
      "5 star Global NCAP rating for both adult and child occupants",
      "1.5 TSI EVO with active cylinder technology and 7 speed DSG on GT trims",
      "Six airbags, ESC, hill hold and multi collision braking as standard",
      "10 inch touchscreen with wireless App Connect and Volkswagen Connect",
      "Electric sunroof, ventilated front seats and wireless charging",
      "Matte Carbon Steel Grey available on the GT Plus"
    ],
    "powertrains": [
      {
        "name": "1.0 TSI",
        "fuel": "Petrol",
        "power": "115 PS",
        "transmission": "6 speed manual, 6 speed automatic"
      },
      {
        "name": "1.5 TSI EVO",
        "fuel": "Petrol",
        "power": "150 PS",
        "transmission": "6-speed manual, 7-speed DSG"
      }
    ],
    "safety": {
      "rating": "5-star Global NCAP (adult and child occupant)",
      "airbags": "6 (standard)",
      "features": [
        "Six airbags standard across the range",
        "Electronic stability control and hill hold",
        "Multi collision braking and TPMS"
      ]
    },
    "technology": [
      "10 inch touchscreen with wireless App Connect and Volkswagen Connect",
      "Electric sunroof, ventilated front seats and wireless charging"
    ],
    "specs": [
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "1.0 TSI turbo petrol, 115 PS; 1.5 TSI EVO turbo petrol, 150 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Power",
        "value": "115 PS and 150 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Transmission",
        "value": "6 speed manual, 6 speed automatic, 7 speed DSG"
      },
      {
        "group": "Efficiency",
        "label": "Mileage",
        "value": "Up to 19.87 kmpl (ARAI)"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Seating",
        "value": "5"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "385 litres"
      },
      {
        "group": "Safety",
        "label": "Safety",
        "value": "5 star Global NCAP, adult and child occupant"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Platform",
        "value": "MQB A0 IN, high strength steel body"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Ground clearance",
        "value": "188 mm"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Fuel tank",
        "value": "50 litres"
      },
      {
        "group": "Ownership",
        "label": "Warranty",
        "value": "4 years or 1,00,000 km, with 3 free services"
      }
    ],
    "variants": [
      {
        "name": "Comfortline"
      },
      {
        "name": "Highline"
      },
      {
        "name": "Topline"
      },
      {
        "name": "GT Line"
      },
      {
        "name": "GT Plus"
      },
      {
        "name": "GT Plus Sport"
      }
    ],
    "colours": [
      {
        "name": "Lava Blue"
      },
      {
        "name": "Curcuma Yellow"
      },
      {
        "name": "Wild Cherry Red"
      },
      {
        "name": "Rising Blue"
      },
      {
        "name": "Candy White"
      },
      {
        "name": "Reflex Silver"
      },
      {
        "name": "Carbon Steel Grey"
      },
      {
        "name": "Deep Black Pearl"
      },
      {
        "name": "Matte Carbon Steel Grey"
      }
    ],
    "faqs": [],
    "ev": null,
    "sourceUrl": "https://www.volkswagen.co.in/en/models/taigun.html",
    "isPublished": true,
    "isFeatured": true,
    "isNewLaunch": false,
    "sortOrder": 10
  },
  {
    "slug": "volkswagen-virtus",
    "name": "Volkswagen Virtus",
    "shortName": "Virtus",
    "tagline": "The sedan, redefined",
    "shortDescription": "5 star Global NCAP rated, with the largest boot in its segment",
    "overview": "The Virtus is for buyers who want a sedan without giving up safety or the drive. It holds a 5 star Global NCAP rating and offers the biggest boot in its class.\n\nThe Chrome line is the quiet one: brightwork, restraint, presence without noise. The Sport line is the GT, with blacked out detailing and the 1.5 TSI EVO behind it. Same car underneath, two very different personalities.\n\nVolkswagen tunes its suspension for stability at speed, which is exactly what a four lane run to Berhampur or Balasore demands. The car settles rather than floats, and stays quiet at cruising speed.\n\nA 521 litre boot swallows a family's luggage for a Puri weekend without any packing strategy. The rear bench is genuinely usable for three adults, which is rare in this class.",
    "category": "sedan",
    "bodyType": "Premium sedan",
    "silhouette": "sedan",
    "accentColor": "#8d1f33",
    "fuelTypes": [
      "Petrol"
    ],
    "transmissions": [
      "Manual",
      "Automatic",
      "DSG"
    ],
    "seating": "5",
    "isElectric": false,
    "designLines": [
      "Chrome",
      "Sport (GT)"
    ],
    "seatingOptions": [],
    "isCbu": false,
    "startingPrice": 1049000,
    "priceLabel": "Starting from",
    "priceNote": "Ex-showroom price as published by Volkswagen India. Confirm the current price and the running scheme with our team.",
    "priceSourceUrl": "https://www.volkswagen.co.in/en/models/virtus.html",
    "priceVerifiedAt": VERIFIED_ON,
    "highlights": [
      "Two design lines: Chrome for understated presence, Sport for the GT character",
      "521 litre boot, the largest in the segment",
      "1.5 TSI EVO GT Plus with 150 PS and a 7 speed DSG",
      "5 star Global NCAP with six airbags standard"
    ],
    "keyFeatures": [
      "Two design lines: Chrome for understated presence, Sport for the GT character",
      "521 litre boot, the largest in the segment",
      "1.5 TSI EVO GT Plus with 150 PS and a 7 speed DSG",
      "5 star Global NCAP with six airbags standard",
      "Ventilated front seats, electric sunroof and wireless App Connect"
    ],
    "powertrains": [
      {
        "name": "1.0 TSI",
        "fuel": "Petrol",
        "power": "115 PS",
        "transmission": "6 speed manual, 6 speed automatic"
      },
      {
        "name": "1.5 TSI EVO",
        "fuel": "Petrol",
        "power": "150 PS",
        "transmission": "6-speed manual, 7-speed DSG"
      }
    ],
    "safety": {
      "rating": "5-star Global NCAP (adult and child occupant)",
      "airbags": "6 (standard)",
      "features": []
    },
    "technology": [
      "Ventilated front seats, electric sunroof and wireless App Connect"
    ],
    "specs": [
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "1.0 TSI turbo petrol, 115 PS; 1.5 TSI EVO turbo petrol, 150 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Power",
        "value": "115 PS and 150 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Transmission",
        "value": "6 speed manual, 6 speed automatic, 7 speed DSG"
      },
      {
        "group": "Efficiency",
        "label": "Mileage",
        "value": "Up to 20.8 kmpl (ARAI)"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Seating",
        "value": "5"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "521 litres"
      },
      {
        "group": "Safety",
        "label": "Safety",
        "value": "5 star Global NCAP, adult and child occupant"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Platform",
        "value": "MQB A0 IN, high strength steel body"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "521 litres"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Fuel tank",
        "value": "45 litres"
      },
      {
        "group": "Ownership",
        "label": "Warranty",
        "value": "4 years or 1,00,000 km, with 3 free services"
      }
    ],
    "variants": [
      {
        "name": "Comfortline"
      },
      {
        "name": "Highline"
      },
      {
        "name": "Topline"
      },
      {
        "name": "GT Line"
      },
      {
        "name": "GT Plus"
      },
      {
        "name": "GT Plus Sport"
      }
    ],
    "colours": [
      {
        "name": "Lava Blue"
      },
      {
        "name": "Wild Cherry Red"
      },
      {
        "name": "Rising Blue"
      },
      {
        "name": "Curcuma Yellow"
      },
      {
        "name": "Candy White"
      },
      {
        "name": "Reflex Silver"
      },
      {
        "name": "Carbon Steel Grey"
      },
      {
        "name": "Deep Black Pearl"
      }
    ],
    "faqs": [],
    "ev": null,
    "sourceUrl": "https://www.volkswagen.co.in/en/models/virtus.html",
    "isPublished": true,
    "isFeatured": true,
    "isNewLaunch": false,
    "sortOrder": 20
  },
  {
    "slug": "volkswagen-tayron-r-line",
    "name": "Volkswagen Tayron R-Line",
    "shortName": "Tayron R-Line",
    "tagline": "Space for everything you plan",
    "shortDescription": "Locally assembled 5 and 7 seat SUV with 4MOTION all wheel drive",
    "overview": "The Tayron R-Line is the SUV for buyers who need three rows without stepping outside German engineering. Locally assembled, all wheel drive, and equipped with Level 2 driver assistance.\n\nMost three row SUVs treat the last row as an afterthought. The Tayron gives it real space, and folds it flat when you would rather have the luggage room instead.\n\nAll wheel drive that reads grip continuously and sends torque where it holds. On monsoon roads between Bhubaneswar and the ghats, that is not a specification, it is a margin.\n\nIQ.DRIVE brings adaptive cruise control, lane assist and front assist together so long highway runs ask less of you. The car holds its lane and its distance while you drive.",
    "category": "suv",
    "bodyType": "Premium SUV",
    "silhouette": "suv",
    "accentColor": "#3c4a5e",
    "fuelTypes": [
      "Petrol"
    ],
    "transmissions": [
      "DSG"
    ],
    "seating": "5 or 7",
    "isElectric": false,
    "designLines": [],
    "seatingOptions": [
      "5 seats",
      "7 seats"
    ],
    "isCbu": false,
    "startingPrice": 4699000,
    "priceLabel": "Starting from",
    "priceNote": "Ex-showroom price as published by Volkswagen India. Confirm the current price and the running scheme with our team.",
    "priceSourceUrl": "https://www.volkswagen.co.in/en/models/tayron.html",
    "priceVerifiedAt": VERIFIED_ON,
    "highlights": [
      "Locally assembled, offered in both 5 and 7 seat layouts",
      "2.0 TSI with 204 PS and 4MOTION all wheel drive",
      "Level 2 ADAS with adaptive cruise and lane assist",
      "IQ.Light LED matrix headlamps"
    ],
    "keyFeatures": [
      "Locally assembled, offered in both 5 and 7 seat layouts",
      "2.0 TSI with 204 PS and 4MOTION all wheel drive",
      "Level 2 ADAS with adaptive cruise and lane assist",
      "IQ.Light LED matrix headlamps",
      "Three zone climate control and a panoramic roof"
    ],
    "powertrains": [
      {
        "name": "2.0 TSI",
        "fuel": "Petrol",
        "power": "204 PS",
        "transmission": "7-speed DSG"
      }
    ],
    "safety": {
      "airbags": "9",
      "adas": "Level 2 ADAS (IQ.DRIVE)",
      "features": [
        "Adaptive cruise control",
        "Lane assist and front assist",
        "Nine airbags"
      ]
    },
    "technology": [
      "IQ.Light LED matrix headlamps",
      "Three zone climate control and a panoramic roof"
    ],
    "specs": [
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "2.0 TSI turbo petrol, 204 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Power",
        "value": "204 PS and 320 Nm"
      },
      {
        "group": "Engine & transmission",
        "label": "Transmission",
        "value": "7 speed DSG with 4MOTION all wheel drive"
      },
      {
        "group": "Efficiency",
        "label": "Mileage",
        "value": "Up to 12.8 kmpl (ARAI)"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Seating",
        "value": "5 or 7"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "Up to 1,905 litres with seats folded"
      },
      {
        "group": "Safety",
        "label": "Safety",
        "value": "Level 2 ADAS with IQ.DRIVE, 9 airbags"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Body type",
        "value": "Premium SUV, locally assembled"
      },
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "1984 cc TSI turbo petrol"
      },
      {
        "group": "Engine & transmission",
        "label": "Drivetrain",
        "value": "4MOTION all wheel drive"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Seating",
        "value": "5 or 7 seats, depending on variant"
      }
    ],
    "variants": [
      {
        "name": "Tayron R-Line 5 seat"
      },
      {
        "name": "Tayron R-Line 7 seat"
      }
    ],
    "colours": [
      {
        "name": "Persimmon Red"
      },
      {
        "name": "Nightshade Blue"
      },
      {
        "name": "Oyster Silver"
      },
      {
        "name": "Grenadilla Black"
      },
      {
        "name": "Pure White"
      }
    ],
    "faqs": [],
    "ev": null,
    "sourceUrl": "https://www.volkswagen.co.in/en/models/tayron.html",
    "isPublished": true,
    "isFeatured": true,
    "isNewLaunch": true,
    "sortOrder": 30
  },
  {
    "slug": "volkswagen-tiguan-r-line",
    "name": "Volkswagen Tiguan R-Line",
    "shortName": "Tiguan R-Line",
    "tagline": "The flagship",
    "shortDescription": "Imported flagship SUV with 4MOTION and Level 2 driver assistance",
    "overview": "The Tiguan R-Line is Volkswagen's flagship SUV in India: imported, all wheel drive, and equipped with the technology package the badge is known for.\n\nThe Tiguan R-Line is imported as a completely built unit, which means it arrives with the specification Europe gets. For buyers moving across from a luxury badge, it is the one that feels familiar.\n\nIQ.Light matrix headlamps, a Harman Kardon system and a cabin finished to a standard the segment does not usually bother with. It is understated in the way expensive things tend to be.\n\nTiguan enquiries are handled by a senior Brand Advisor from our Pahal showroom, including a home demonstration anywhere in Bhubaneswar or Cuttack and a walkthrough of allocation and timelines.",
    "category": "suv",
    "bodyType": "Luxury SUV",
    "silhouette": "suv",
    "accentColor": "#243447",
    "fuelTypes": [
      "Petrol"
    ],
    "transmissions": [
      "DSG"
    ],
    "seating": "5",
    "isElectric": false,
    "designLines": [],
    "seatingOptions": [],
    "isCbu": true,
    "startingPrice": 4711000,
    "priceLabel": "Starting from",
    "priceNote": "Ex-showroom price as published by Volkswagen India. Confirm the current price and the running scheme with our team.",
    "priceSourceUrl": "https://www.volkswagen.co.in/en/models/tiguan-r-line.html",
    "priceVerifiedAt": VERIFIED_ON,
    "highlights": [
      "2.0 TSI with 204 PS and 4MOTION all wheel drive",
      "Level 2 ADAS with adaptive cruise control",
      "Harman Kardon sound system",
      "IQ.Light LED matrix headlamps"
    ],
    "keyFeatures": [
      "2.0 TSI with 204 PS and 4MOTION all wheel drive",
      "Level 2 ADAS with adaptive cruise control",
      "Harman Kardon sound system",
      "IQ.Light LED matrix headlamps",
      "Massage function for the driver seat, three zone climate"
    ],
    "powertrains": [
      {
        "name": "2.0 TSI",
        "fuel": "Petrol",
        "power": "204 PS",
        "transmission": "7-speed DSG"
      }
    ],
    "safety": {
      "airbags": "9",
      "adas": "Level 2 ADAS (IQ.DRIVE)",
      "features": []
    },
    "technology": [
      "Harman Kardon sound system",
      "IQ.Light LED matrix headlamps",
      "Massage function for the driver seat, three zone climate"
    ],
    "specs": [
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "2.0 TSI turbo petrol, 204 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Power",
        "value": "204 PS and 320 Nm"
      },
      {
        "group": "Engine & transmission",
        "label": "Transmission",
        "value": "7 speed DSG with 4MOTION all wheel drive"
      },
      {
        "group": "Efficiency",
        "label": "Mileage",
        "value": "Up to 12.9 kmpl (ARAI)"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Seating",
        "value": "5"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "652 litres, up to 1,650 litres folded"
      },
      {
        "group": "Safety",
        "label": "Safety",
        "value": "Level 2 ADAS, 9 airbags"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Body type",
        "value": "Luxury SUV, completely built unit"
      },
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "1984 cc TSI turbo petrol"
      },
      {
        "group": "Engine & transmission",
        "label": "Drivetrain",
        "value": "4MOTION all wheel drive"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "652 litres, 1,650 litres folded"
      }
    ],
    "variants": [
      {
        "name": "Tiguan R-Line"
      }
    ],
    "colours": [
      {
        "name": "Nightshade Blue"
      },
      {
        "name": "Oyster Silver"
      },
      {
        "name": "Grenadilla Black"
      },
      {
        "name": "Persimmon Red"
      }
    ],
    "faqs": [],
    "ev": null,
    "sourceUrl": "https://www.volkswagen.co.in/en/models/tiguan-r-line.html",
    "isPublished": true,
    "isFeatured": false,
    "isNewLaunch": false,
    "sortOrder": 40
  },
  {
    "slug": "volkswagen-golf-gti",
    "name": "Volkswagen Golf GTI",
    "shortName": "Golf GTI",
    "tagline": "The original",
    "shortDescription": "265 PS, limited India allocation, the car that created the hot hatch",
    "overview": "The Golf GTI is the car that created the hot hatch category, and India gets it in limited numbers as a completely built unit import.\n\nA practical hatchback that happens to be quick. The GTI has never needed a wing or a shout to make its point, and this generation carries 265 PS with the same restraint.\n\nAdaptive chassis control means Comfort is genuinely comfortable and Sport genuinely is not. It is a car you can drive to work and still enjoy on an empty stretch on Sunday morning.\n\nIndia receives the GTI in small numbers. If you want one delivered in Bhubaneswar, the queue matters more than the price, so speak to us early and we will tell you exactly where allocation stands.",
    "category": "performance",
    "bodyType": "Performance hatchback",
    "silhouette": "hatchback",
    "accentColor": "#b41f2e",
    "fuelTypes": [
      "Petrol"
    ],
    "transmissions": [
      "DSG"
    ],
    "seating": "5",
    "isElectric": false,
    "designLines": [],
    "seatingOptions": [],
    "isCbu": true,
    "startingPrice": 5090000,
    "priceLabel": "Starting from",
    "priceNote": "Ex-showroom price as published by Volkswagen India. Confirm the current price and the running scheme with our team.",
    "priceSourceUrl": "https://www.volkswagen.co.in/en/models/golf-gti.html",
    "priceVerifiedAt": VERIFIED_ON,
    "highlights": [
      "265 PS 2.0 TSI, 0 to 100 kmph in about 5.9 seconds",
      "Electronic front differential lock for sharper corner exit",
      "The tartan sport seats, unchanged in spirit since 1976",
      "Adaptive chassis control with driving profile selection"
    ],
    "keyFeatures": [
      "265 PS 2.0 TSI, 0 to 100 kmph in about 5.9 seconds",
      "Electronic front differential lock for sharper corner exit",
      "The tartan sport seats, unchanged in spirit since 1976",
      "Adaptive chassis control with driving profile selection",
      "Limited allocation for India, booking priority applies"
    ],
    "powertrains": [
      {
        "name": "2.0 TSI",
        "fuel": "Petrol",
        "power": "265 PS",
        "transmission": "7-speed DSG"
      }
    ],
    "safety": {
      "airbags": "8",
      "features": []
    },
    "technology": [],
    "specs": [
      {
        "group": "Engine & transmission",
        "label": "Engine",
        "value": "2.0 TSI turbo petrol, 265 PS"
      },
      {
        "group": "Engine & transmission",
        "label": "Power",
        "value": "265 PS and 370 Nm"
      },
      {
        "group": "Engine & transmission",
        "label": "Transmission",
        "value": "7 speed DSG"
      },
      {
        "group": "Efficiency",
        "label": "Mileage",
        "value": "Up to 12.6 kmpl (ARAI)"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Seating",
        "value": "5"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Boot space",
        "value": "374 litres"
      },
      {
        "group": "Safety",
        "label": "Safety",
        "value": "8 airbags, ESC, Level 2 driver assistance"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Body type",
        "value": "Performance hatchback, completely built unit"
      },
      {
        "group": "Engine & transmission",
        "label": "0 to 100 kmph",
        "value": "About 5.9 seconds"
      },
      {
        "group": "Engine & transmission",
        "label": "Top speed",
        "value": "250 kmph, electronically limited"
      },
      {
        "group": "Dimensions & capacity",
        "label": "Allocation",
        "value": "Limited units for India"
      }
    ],
    "variants": [
      {
        "name": "Golf GTI"
      }
    ],
    "colours": [
      {
        "name": "Kings Red"
      },
      {
        "name": "Oryx White"
      },
      {
        "name": "Moonstone Grey"
      },
      {
        "name": "Grenadilla Black"
      }
    ],
    "faqs": [],
    "ev": null,
    "sourceUrl": "https://www.volkswagen.co.in/en/models/golf-gti.html",
    "isPublished": true,
    "isFeatured": false,
    "isNewLaunch": false,
    "sortOrder": 50
  }
];
