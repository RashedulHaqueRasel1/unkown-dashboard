import { encode } from "uqr";
import { QR_QUIET_ZONE, qrSvgPath } from "@/lib/utils/qr";

/** Draws the path back onto a grid, to compare it with the encoder's modules. */
function paint(path: string, size: number) {
  const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  for (const [, x, y, run] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let i = 0; i < Number(run); i += 1) grid[Number(y)][Number(x) + i] = true;
  }
  return grid;
}

describe("qrSvgPath", () => {
  const address = "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE";

  it("draws exactly the encoder's dark modules, inside the quiet zone", () => {
    const { size, path } = qrSvgPath(address);
    const { size: inner, data } = encode(address, { ecc: "M", border: 0 });
    expect(size).toBe(inner + QR_QUIET_ZONE * 2);

    const grid = paint(path, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const inside = x >= QR_QUIET_ZONE && y >= QR_QUIET_ZONE && x < size - QR_QUIET_ZONE && y < size - QR_QUIET_ZONE;
        expect(grid[y][x]).toBe(inside ? data[y - QR_QUIET_ZONE][x - QR_QUIET_ZONE] : false);
      }
    }
  });

  it("joins each run of dark modules along a row into one rectangle", () => {
    const { path } = qrSvgPath(address);
    const rects = [...path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map(([, x, y, run]) => ({ x: +x, y: +y, run: +run }));
    // No rectangle starts where the one before it on the same row ends.
    rects.forEach((r, i) => {
      const prev = rects[i - 1];
      if (prev && prev.y === r.y) expect(prev.x + prev.run).toBeLessThan(r.x);
    });
  });

  it("gives a bigger code for a longer address", () => {
    expect(qrSvgPath(`0x${"a".repeat(40)}`).size).toBeGreaterThanOrEqual(qrSvgPath("short").size);
  });
});
