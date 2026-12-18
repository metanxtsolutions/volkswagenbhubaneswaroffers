# Vehicle photo credits

The card photo for each model is a freely licensed photo from Wikimedia Commons, self-hosted as
`public/images/vehicles/<slug>/cutout.webp` and set as `cardImage` by `src/db/seed/vehicle-images.ts`. Hero banners and
galleries are not photos yet: the studio render is shown there until the dealer media kit arrives.

Every licence below except CC0 requires attribution on publication. Credit each photographer wherever the image appears
publicly: a visible credit line, or a linked "Photo credits" page, satisfies this. A machine-readable copy of this table
sits next to the files in `public/images/vehicles/SOURCES.md`.

| Model | File | Subject | Photographer | Licence | Source |
| --- | --- | --- | --- | --- | --- |
| Taigun | `public/images/vehicles/volkswagen-taigun/cutout.webp` | 2021 Taigun 1.5 TSI GT, **India spec** | DriveSpark (frame from a DriveSpark YouTube video) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | [Commons file page](https://commons.wikimedia.org/wiki/File:2021_Volkswagen_Taigun_1.5_TSI_GT_(India)_front_view_01.png) |
| Virtus | `public/images/vehicles/volkswagen-virtus/cutout.webp` | 2022 Virtus 1.5 GT, **India spec** | DriveSpark (frame from a DriveSpark YouTube video) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) | [Commons file page](https://commons.wikimedia.org/wiki/File:2022_Volkswagen_Virtus_1.5_GT_(India)_front_view_01.png) |
| Tayron R-Line | `public/images/vehicles/volkswagen-tayron-r-line/cutout.webp` | Tayron (second generation), European spec | Alexander Migl ([Alexander-93](https://commons.wikimedia.org/wiki/User:Alexander-93)) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons file page](https://commons.wikimedia.org/wiki/File:Volkswagen_Tayron_II_DSC_7806.jpg) |
| Tiguan R-Line | `public/images/vehicles/volkswagen-tiguan-r-line/cutout.webp` | Tiguan eTSI R-Line (third generation, 2024), Japan spec, right-hand drive | [Oq10pass](https://commons.wikimedia.org/wiki/User:Oq10pass) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (no attribution required, credited anyway) | [Commons file page](https://commons.wikimedia.org/wiki/File:Volkswagen_Tiguan_eTSI_R-Line_%2725_(1).jpg) |
| Golf GTI | `public/images/vehicles/volkswagen-golf-gti/cutout.webp` | Golf GTI Mk8, Dolphin Grey | [Damian B Oh](https://commons.wikimedia.org/wiki/User:Damian_B_Oh) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons file page](https://commons.wikimedia.org/wiki/File:Volkswagen_Golf_GTI_Mk8_Dolphin_Gray_Metallic_(3).jpg) |

## How the files were made (16 Dec 2026)

- Wikimedia refuses scripted downloads of full-size originals (HTTP 429, "use thumbnail images in sizes listed on
  https://w.wiki/GHai"), so each photo was fetched as a standard-size Commons thumbnail: 1280 px wide for the Taigun and
  Virtus (their originals are 1920 and 1447 px), 1920 px wide for the others.
- Converted to WebP with sharp, at most 1600 px wide and never enlarged: Taigun 1280 x 853, Virtus 1280 x 720,
  Tayron 1600 x 769, Tiguan 1600 x 1113, Golf GTI 1600 x 1000 (cropped to the car from the full frame).
- The Golf GTI crop and every WebP conversion are adaptations. The CC BY-SA 4.0 photos (Tayron, Golf GTI) and their
  adaptations stay under CC BY-SA 4.0.

## Cleanup (18 Dec 2026)

- Background removed locally with rembg (isnet-general-use model), keeping only the largest object so the neighbouring
  car beside the Golf GTI is gone. Number plates on the Taigun, Virtus and Tayron are covered with a blank plate in the
  plate's own colour (the Golf GTI and Tiguan plates were already blank in the source). A soft ground shadow is added.
- Saved as transparent `cutout.webp` (at most 1600 px wide) and shown on the site's studio backdrop. These are further
  adaptations: the CC BY 3.0 photos must say they were changed (the photo credits page does), and the CC BY-SA 4.0
  adaptations stay under CC BY-SA 4.0.

## Read before treating these as final

- **Taigun and Virtus** are the real India-market car, GT trim, so they represent what the dealership sells. Both show
  press test registration plates.
- **Tiguan R-Line**: the photo first listed here (`File:Volkswagen_Tiguan_R_Line.jpg`, Mateusmatsuda, CC BY 4.0) shows the
  previous generation Tiguan Allspace, not the current Tiguan R-Line sold in India, so it was not used. It was replaced
  with a third generation Tiguan R-Line (Japan spec, right-hand drive like India).
- **Tayron R-Line** is the correct generation (European spec), and **Golf GTI** is a Mk8, which may be the pre-facelift
  car while India sells the facelifted Mk8.5. Colour, trim and detailing can differ from the India-market unit.
- Replace any of them with dealer-supplied Volkswagen India photography when it becomes available: upload it in Admin,
  Vehicles, or replace the file at the same path and update this table.
