// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.
import type { BrandState } from "./morphs";



/**

 * Retail department → brand state.

 *

 * `products.department` (backend) is the domain source of truth, so

 * presentation derives the mark from it instead of hardcoding a state per

 * screen. Unknown departments fall back to the neutral supermarket mark rather

 * than guessing.

 */

const DEPARTMENT_BRAND_STATE: Record<string, BrandState> = {

  grocery: "idle",

  groceries: "idle",

  supermarket: "idle",

  nxiba: "nxiba",

  clothing: "nxiba",

  apparel: "nxiba",

  sella: "sella",

  liquor: "sella",

  alcohol: "sella",

  fuel: "fuel",

  forecourt: "fuel",

};



export function brandStateForDepartment(department?: string | null): BrandState {

  const key = department?.trim().toLowerCase();

  return (key && DEPARTMENT_BRAND_STATE[key]) || "idle";

}

