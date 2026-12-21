import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";

export function readWishketMarkup(name: "header" | "gaia" | "footer") {
  return readFileSync(join(process.cwd(), "src/components/landing/wishket-markup", `${name}.html`), "utf8");
}
