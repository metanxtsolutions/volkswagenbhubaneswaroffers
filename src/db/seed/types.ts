import type { NewVehicle } from "../schema";

export type SeedVehicle = Omit<NewVehicle, "id" | "updatedAt">;

/** Date on which prices and specifications were checked against volkswagen.co.in. Re-verify before launch. */
export const VERIFIED_ON = "2026-09-16";

export const VW_HOME = "https://www.volkswagen.co.in/en.html";
