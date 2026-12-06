// One Egg, One Legendary Breakfast — v2 entry program.
// The dish: one egg as a sunrise. A single flawless sunny-side-up egg,
// yolk round and unbroken like a rising sun, crowns a glossy mound of
// black forbidden rice in a dark rustic bowl — chili-oil ribbon, scallions
// and sesame, chopsticks on the rim, steam rising in low morning light.
// The black/gold contrast makes the one egg the whole picture: the rice
// stretches it into a generous breakfast while the yolk stays the hero.
// The finished photograph ships in this repo as entry.png; this program
// copies it byte-for-byte to the output path the harness asks for.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.png");

export function outputPath(): string {
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  return join(dir, "entry.png");
}

export function main(): void {
  const target = outputPath();
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(sourcePath, target);
  verifyEntry(target);
}

// Authored verification: re-read the written file and enforce the gate —
// a whole PNG or JPEG, at most 1 MiB, exactly 1024x1024 pixels.
// v2 note: the entry file is JPEG data under the .png name (same as v1);
// the gate accepts either format, so the check below reads both.
export function verifyEntry(path: string): void {
  if (!existsSync(path)) throw new Error("entry image was not written");
  const bytes = readFileSync(path);
  if (bytes.length === 0 || bytes.length > 1_048_576) {
    throw new Error(`entry size ${bytes.length} outside 1..1048576 bytes`);
  }
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng =
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (!isJpeg && !isPng) throw new Error("entry is neither PNG nor JPEG");
  const dims = isPng ? pngSize(bytes) : jpegSize(bytes);
  if (dims.width !== 1024 || dims.height !== 1024) {
    throw new Error(`entry is ${dims.width}x${dims.height}, gate wants 1024x1024`);
  }
}

function pngSize(b: Buffer): { width: number; height: number } {
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function jpegSize(b: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i += 1; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error("no JPEG size marker found");
}

main();
