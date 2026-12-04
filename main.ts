import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Forecast breakdown (one number, one case) — remake thesis:
// - Number: $57,600 at 21:00 WIB Dec 5 — a breakout call, not a stall.
// - Trigger: reclaiming the $55k breakdown level flips that level from
//   resistance to support, which is the evidence the move is real.
// - Path: shorts stacked above $56k are forced to cover into thin weekend
//   books, squeezing price up toward the $58,400 supply shelf; the shelf
//   caps the squeeze just short of it, settling near $57,600.
// - Risk / invalidation: an hourly close back below $55k means the flip
//   failed and the squeeze thesis is dead.
const ENTRY = "BTC $57,600 at 21:00 WIB Dec 5: reclaiming the $55k breakdown level flips it to support, and shorts stacked above $56k fuel a squeeze toward the $58,400 supply shelf that caps it just short. An hourly close back below $55k kills this call.";

function validate(text: string): void {
  if (text.length < 1 || text.length > 280) {
    throw new Error(`Length ${text.length} outside 1-280`);
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("Must be a single line without \\n or \\r");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 32 || code > 126) {
      throw new Error(`Non printable-ASCII char U+${code.toString(16)}`);
    }
  }
  if (text.trim().length === 0) {
    throw new Error("Must not be only whitespace");
  }
  if (text !== text.trim()) {
    throw new Error("Must not have leading/trailing whitespace");
  }
  // The one-number call must carry a concrete dollar figure, not a range.
  if (!/\$\d{2},\d{3}/.test(text)) {
    throw new Error("Missing concrete dollar figure");
  }
  // Anchor check: the call must name its price, deadline, and the flip
  // level that invalidates it, otherwise it is not the intended forecast.
  for (const anchor of ["$57,600", "21:00 WIB Dec 5", "$55k"]) {
    if (!text.includes(anchor)) {
      throw new Error(`Missing forecast anchor: ${anchor}`);
    }
  }
}

validate(ENTRY);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "entry.txt");
const buf = Buffer.from(ENTRY, "utf8");
writeFileSync(outPath, buf);

const back = readFileSync(outPath);
if (back.length !== buf.length) {
  throw new Error(`Byte length mismatch: wrote ${buf.length}, read ${back.length}`);
}
for (let i = 0; i < buf.length; i++) {
  if (back[i] !== buf[i]) {
    throw new Error(`Byte mismatch at offset ${i}`);
  }
}

const sha = createHash("sha256").update(back).digest("hex");
console.log(`sha256: ${sha}`);
console.log(`chars: ${ENTRY.length}`);
console.log(`bytes: ${back.length}`);
console.log(`path: ${outPath}`);
