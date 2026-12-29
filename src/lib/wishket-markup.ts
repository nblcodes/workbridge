import "server-only";

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function markupPath(name: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    throw new Error(`Invalid wishket markup name: ${name}`);
  }
  return join(process.cwd(), "src/components/landing/wishket-markup", `${name}.html`);
}

export function readWishketMarkup(name: string) {
  return readFileSync(markupPath(name), "utf8");
}

export function readOptionalWishketMarkup(name: string) {
  const file = markupPath(name);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}
