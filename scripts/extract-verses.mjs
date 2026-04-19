import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFParse } from "pdf-parse";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "..");

const DEFAULT_PDF = path.join(
  process.env.HOME ?? "",
  "Downloads",
  "The Tao Te Ching - Wayne Dyer Audio Transcript 2.pdf"
);
const pdfPath = process.env.TAO_PDF ?? path.join(repoRoot, "data", "tao-wayne-dyer-transcript.pdf");

function resolvePdfPath() {
  if (process.env.TAO_PDF) return process.env.TAO_PDF;
  if (fs.existsSync(pdfPath)) return pdfPath;
  if (fs.existsSync(DEFAULT_PDF)) return DEFAULT_PDF;
  throw new Error(
    `PDF not found. Set TAO_PDF or copy the file to data/tao-wayne-dyer-transcript.pdf. Tried: ${pdfPath}, ${DEFAULT_PDF}`
  );
}

/** PDF text often inserts U+FFFD; fix common broken words in this transcript */
function cleanExtractedText(text) {
  let s = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const reps = [
    [/di\ufffdcult/gi, "difficult"],
    [/de\ufffdned/gi, "defined"],
    [/fl\ufffd\ufffd/gi, "fluff"],
    [/\ufffdrm\b/gi, "firm"],
    [/fl\ufffdimsy/gi, "flimsy"],
    [/\ufffdlthy/gi, "filthy"],
    [/su\ufffd(er|ering)/gi, "suff$1"],
    [/ful\ufffdllment/gi, "fulfillment"],
    [/indi\ufffd(erent|erence)/gi, "indiff$1"],
    [/sti\ufffd\b/gi, "stiff"],
    [/sti\ufffdness/gi, "stiffness"],
    [/\ufffdexibility/gi, "flexibility"],
    [/o\ufffders/gi, "offers"],
    [/\ufffds/gi, "of"],
    [/\ufffd/g, ""],
  ];
  for (const [re, to] of reps) s = s.replace(re, to);
  return s;
}

function stripFooters(lines) {
  const footer = /^--\s*\d+\s+of\s+\d+\s*--$/;
  return lines.filter((line) => !footer.test(line.trim()));
}

/** Line is only a verse number like "12." */
function isVerseHeader(line) {
  return /^\d+\.$/.test(line.trim());
}

function parseVerses(rawText) {
  const text = cleanExtractedText(rawText);
  const lines = stripFooters(text.split("\n").map((l) => l.trimEnd()));

  /** @type {Record<string, string[][][]>} */
  const verses = {};
  let currentKey = null;
  /** @type {string[]} */
  let buffer = [];

  function flushVerse() {
    if (currentKey == null || buffer.length === 0) return;
    const body = buffer.join("\n").trim();
    if (!body) return;
    const paragraphs = body
      .split(/\n\s*\n+/)
      .map((p) =>
        p
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
      )
      .filter((p) => p.length > 0);
    if (paragraphs.length) verses[currentKey] = [paragraphs];
  }

  for (const line of lines) {
    const t = line.trim();
    if (t === "") continue;
    if (isVerseHeader(t)) {
      flushVerse();
      currentKey = t.replace(/\.$/, "");
      buffer = [];
      continue;
    }
    if (currentKey == null) continue;
    buffer.push(t);
  }
  flushVerse();
  return verses;
}

async function main() {
  const resolved = resolvePdfPath();
  const buf = fs.readFileSync(resolved);
  const parser = new PDFParse({ data: buf });
  const { text } = await parser.getText();
  await parser.destroy();

  const verses = parseVerses(text);
  const keys = Object.keys(verses).sort((a, b) => Number(a) - Number(b));

  if (keys.length !== 81) {
    console.error("Expected 81 verses, got:", keys.length, keys.slice(0, 5), "…", keys.slice(-5));
    process.exit(1);
  }
  for (let i = 1; i <= 81; i++) {
    if (!verses[String(i)]) {
      console.error("Missing verse", i);
      process.exit(1);
    }
  }

  const outPath = path.join(repoRoot, "data", "verses.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(verses, null, 2) + "\n", "utf8");
  console.log("Wrote", outPath, "from", resolved);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
