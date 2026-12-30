import CWL001 from "../templates/secret-letter/config";
import CWL002 from "../templates/midnight-birthday/config";
import CWL003 from "../templates/birthday-cake/config";
import CWL004 from "../templates/gift-box/config";
import CWL005 from "../templates/love-story/config";
import CWL006 from "../templates/scrapbook/config";
import CWL007 from "../templates/reasons/config";
import CWL008 from "../templates/universe/config";
import CWL009 from "../templates/playlist/config";
import CWL010 from "../templates/scratch-card/config";
import CWL011 from "../templates/puzzle/config";
import CWL012 from "../templates/friendship/config";
import CWL013 from "../templates/apology/config";
import CWL014 from "../templates/cinema/config";
import CWL015 from "../templates/wedding/config";
import { premium, classic } from "../templates/new-year/config";
export const storefront = [
  "new-year",
  "secret-letter",
  "birthday-cake",
  "love-story",
];
export function onStorefront(slug: string) {
  return storefront.includes(slug === "new-year-classic" ? "new-year" : slug);
}
const definitions = [
  CWL001,
  CWL002,
  CWL003,
  CWL004,
  CWL005,
  CWL006,
  CWL007,
  CWL008,
  CWL009,
  CWL010,
  CWL011,
  CWL012,
  CWL013,
  CWL014,
  CWL015,
  premium,
  classic,
];
export type Product = (typeof products)[number];
export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug || p.legacy.includes(slug));
}
export const schemas: Record<string, (typeof definitions)[number]["schema"]> =
  {};
export const products = definitions.map((definition) => {
  const { schema, ...product } = definition;
  schemas[product.id] = schema;
  return product;
});
