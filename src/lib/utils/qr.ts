import { encode } from "uqr";

/** Light modules kept round the code so scanners can find its edges (the QR spec asks for 4). */
export const QR_QUIET_ZONE = 4;

/**
 * Text (an authenticator setup link) as a QR code, ready for an `<svg>`: `size` is the side of
 * the viewBox in modules (quiet zone included) and `path` draws every dark
 * module, with each run along a row joined into one rectangle to keep it short.
 * Medium error correction: the code stays readable on a scratched screen
 * without growing much.
 */
export function qrSvgPath(text: string): { size: number; path: string } {
  const { size, data } = encode(text, { ecc: "M", border: 0 });
  let path = "";
  data.forEach((row, y) => {
    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x += 1;
        continue;
      }
      const start = x;
      while (x < size && row[x]) x += 1;
      path += `M${start + QR_QUIET_ZONE} ${y + QR_QUIET_ZONE}h${x - start}v1h-${x - start}z`;
    }
  });
  return { size: size + QR_QUIET_ZONE * 2, path };
}
