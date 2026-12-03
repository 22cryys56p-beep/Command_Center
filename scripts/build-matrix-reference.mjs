// Generates the Matrix reference files from Matrix Documents A to D (read-only on the Matrix).
// Usage:  node scripts/build-matrix-reference.mjs          write the reference files
//         node scripts/build-matrix-reference.mjs --check  report whether they are up to date (exit 1 if stale)
// The output is derived. The Matrix files remain the authoritative wording. No dates are written, so the
// output is identical unless the Matrix or the topics file changes.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MATRIX = path.join(ROOT, "docs/architecture/phase-4-matrix");
const OUT = path.join(ROOT, "docs/indexes/matrix-reference");
const TOPICS = path.join(ROOT, "scripts/matrix-reference-topics.json");
const CHECK = process.argv.includes("--check");

function docDir(letter) {
  const d = fs.readdirSync(MATRIX).filter((n) => new RegExp("_Doc_" + letter + "_").test(n));
  if (d.length !== 1) throw new Error("expected exactly one folder for Document " + letter + ", found " + d.length);
  return path.join(MATRIX, d[0]);
}
function files(dir) {
  const stepStart = (n) => parseInt((n.match(/Steps-(\d+)/) || [0, 0])[1], 10);
  return fs.readdirSync(dir).filter((n) => n.endsWith(".md")).sort((a, b) => stepStart(a) - stepStart(b));
}

// ---- parse Document A: sections and rows ----
const sectionsA = []; // {id, title, kind, rows:[]}
const sourceFiles = [];
for (const f of files(docDir("A"))) {
  const rel = path.relative(ROOT, path.join(docDir("A"), f));
  sourceFiles.push(rel);
  let cur = null;
  for (const line of fs.readFileSync(path.join(docDir("A"), f), "utf8").split("\n")) {
    let m = line.match(/^###\s+Category\s+(\d+)\s+—\s+(.*)$/);
    if (m) { cur = { id: m[1], title: m[2].trim(), kind: "cat", rows: [], file: rel }; sectionsA.push(cur); continue; }
    m = line.match(/^##\s+(Cross-Category Architectural Foundations \(Steps (\d+)–(\d+)\))/);
    if (m) { cur = { id: "X" + m[2] + "-" + m[3], title: m[1], kind: "xcat", rows: [], file: rel }; sectionsA.push(cur); continue; }
    if (/^#{1,6}\s/.test(line)) { continue; }
    if (cur == null || line.startsWith("- ") === false) continue;
    const r = line.match(/^- P4-R(\d+)(?: \(([^)]+)\))? — (.*)$/);
    const body = r ? r[3] : line.slice(2);
    const t = body.match(/^(.*?) — (KEEP-[A-Za-z0-9]+)(.*)$/s);
    const text = t ? t[1] : body;
    const tier = t ? t[2].replace("KEEP-", "") : "";
    const rest = t ? t[3].trim() : "";
    const dates = [...rest.matchAll(/\(annotation, (\d{4}-\d{2}-\d{2})\)/g)].map((x) => x[1]);
    cur.rows.push({ num: r ? parseInt(r[1], 10) : null, qual: r && r[2] ? r[2] : "", text, tier, annotation: rest, dates, sec: cur, file: rel });
  }
}
const allRows = sectionsA.flatMap((s) => s.rows);
const numbered = allRows.filter((r) => r.num !== null);

// ---- parse Documents B, C, D: bullet blocks per section ----
function parseOther(letter) {
  const out = [];
  for (const f of files(docDir(letter))) {
    const rel = path.relative(ROOT, path.join(docDir(letter), f));
    let sec = { id: "-", title: "(no section)" }; let block = null;
    const flush = () => { if (block) { out.push({ ...block, text: block.lines.join("\n").replace(/\s+$/, ""), doc: letter, file: rel }); block = null; } };
    for (const line of fs.readFileSync(path.join(docDir(letter), f), "utf8").split("\n")) {
      let m = line.match(/^###\s+Category\s+(\d+)\s+—\s+(.*)$/);
      if (m) { flush(); sec = { id: m[1], title: m[2].trim() }; continue; }
      m = line.match(/^##\s+(Cross-Category Architectural Foundations \(Steps (\d+)–(\d+)\))/);
      if (m) { flush(); sec = { id: "X" + m[2] + "-" + m[3], title: m[1] }; continue; }
      if (/^#{1,6}\s/.test(line)) { flush(); continue; }
      if (line.startsWith("- ")) { flush(); block = { sec: sec.id, secTitle: sec.title, lines: [line] }; continue; }
      if (block) { if (line.trim() === "") { flush(); } else block.lines.push(line); }
    }
    flush();
  }
  return out;
}
const docB = parseOther("B"), docC = parseOther("C"), docD = parseOther("D");

// ---- hashing for the source stamp ----
const hash = crypto.createHash("sha256");
for (const l of ["A", "B", "C", "D"]) for (const f of files(docDir(l))) hash.update(fs.readFileSync(path.join(docDir(l), f)));
hash.update(fs.readFileSync(TOPICS));
const SOURCE_HASH = hash.digest("hex").slice(0, 16);

// ---- helpers ----
const label = (r) => "P4-R" + r.num + (r.qual ? " (" + r.qual + ")" : "");
const secLabel = (s) => (s.kind === "cat" ? "Cat " + s.id : "Cross-Cat " + s.id.slice(1));
const rowLine = (r) => (r.num !== null ? "- " + label(r) : "- [unnumbered, " + secLabel(r.sec) + "]") + " — " + r.text + (r.tier ? " — " + r.tier : "") + (r.dates.length ? "  **[ANNOTATED " + r.dates.join(", ") + "]**" : "");
const fm = (title, extra = {}) => "---\ntype: matrix-reference\nderived: true\nauthority: none (derived; the Matrix Document files hold the authoritative wording)\nsource_hash: " + SOURCE_HASH + "\n" + Object.entries(extra).map(([k, v]) => k + ": " + v).join("\n") + (Object.keys(extra).length ? "\n" : "") + "---\n\n# " + title + "\n\n";
const REGEN = "Regenerate with `node scripts/build-matrix-reference.mjs` (check with `--check`). Do not edit this file by hand.\n";

function annotationBlock(r) {
  if (r.annotation === "") return "";
  const parts = r.annotation.split(/(?=\*(?:Clarified|Annotation))/).map((x) => x.trim()).filter(Boolean);
  return parts.map((p) => "  > " + p).join("\n") + "\n";
}

const outputs = {};

// ---- 1. catalog ----
{
  let s = fm("Matrix A Reference Index", { rows: numbered.length + " numbered, " + (allRows.length - numbered.length) + " unnumbered" });
  s += "Derived catalog of **every requirement in Matrix Document A**: " + numbered.length + " numbered rows and " + (allRows.length - numbered.length) + " unnumbered bullets (including the Cross-Category Architectural Foundations sections), in Matrix order within each category, with the **exact wording** of each row and its tier. Rows marked **[ANNOTATED]** carry a ruling or clarification in the Matrix; the full annotation text is in the Matrix file and on the relevant topic page.\n\n";
  s += "How to use: (1) start with the topic pages in this folder if your question matches one; (2) look up an R-number in the numeric table; (3) read the category; (4) check the deferred, removed and open items for that category in `CC_Matrix BCD Items by Category.md`. Never cite a requirement without reading its row here or in the Matrix: qualifiers matter.\n\n" + REGEN + "\n";
  s += "## Numeric lookup (R-number: category)\n\n";
  const byNum = [...numbered].sort((a, b) => a.num - b.num || a.qual.localeCompare(b.qual));
  s += byNum.map((r) => "R" + r.num + (r.qual ? "(" + r.qual + ")" : "") + ":" + (r.sec.kind === "cat" ? r.sec.id : "X" + r.sec.id.slice(1))).join("  ") + "\n\n";
  s += "## Topic pages\n\n- `matrix-reference/CC_Matrix Topic - Flags and Blockers.md`\n- `matrix-reference/CC_Matrix Topic - Where Left Off and Re-entry.md`\n- `matrix-reference/CC_Matrix Topic - AI Authority Access and Provenance.md`\n- `matrix-reference/CC_Matrix Topic - Dashboard and Workspace Boundary.md`\n\n";
  s += "## Requirements by category\n\n";
  for (const sec of sectionsA) {
    const b = docB.filter((x) => x.sec === sec.id).length, c = docC.filter((x) => x.sec === sec.id).length, d = docD.filter((x) => x.sec === sec.id).length;
    s += "### " + (sec.kind === "cat" ? "Category " + sec.id + " — " : "") + sec.title + "\n\n";
    s += "*Other documents for this section: Document B (deferred) " + b + ", Document C (removed or revised) " + c + ", Document D (open) " + d + ". Source: `" + sec.file + "`.*\n\n";
    s += sec.rows.map(rowLine).join("\n") + "\n\n";
  }
  outputs["CC_Matrix A Reference Index.md"] = s;
}

// ---- 2. B/C/D by category ----
{
  let s = fm("Matrix Deferred, Removed and Open Items by Category");
  s += "Verbatim items from Matrix Document B (deferred: to do later), Document C (removed or revised: with the reasons) and Document D (open: undecided), grouped by category so that a category read shows what the Document A rows leave out. Sections with no B, C or D item are omitted.\n\n" + REGEN + "\n";
  const ids = [...new Set([...sectionsA.map((x) => x.id), ...docB, ...docC, ...docD].map((x) => (typeof x === "string" ? x : x.sec || x.id)))];
  const order = (id) => (id.startsWith("X") ? 1000 + parseInt(id.slice(1), 10) : parseInt(id, 10));
  for (const id of ids.sort((a, b) => order(a) - order(b))) {
    const bb = docB.filter((x) => x.sec === id), cc = docC.filter((x) => x.sec === id), dd = docD.filter((x) => x.sec === id);
    if (bb.length === 0 && cc.length === 0 && dd.length === 0) continue;
    const title = (sectionsA.find((x) => x.id === id) || [...bb, ...cc, ...dd][0] && { title: [...bb, ...cc, ...dd][0].secTitle }).title;
    s += "## " + (id.startsWith("X") ? "" : "Category " + id + " — ") + title + "\n\n";
    for (const [name, arr] of [["Document B (deferred)", bb], ["Document C (removed or revised)", cc], ["Document D (open)", dd]]) {
      if (arr.length === 0) continue;
      s += "**" + name + "**\n\n" + arr.map((x) => x.text).join("\n") + "\n\n";
    }
  }
  outputs["CC_Matrix BCD Items by Category.md"] = s;
}

// ---- 3. topic pages ----
const cfg = JSON.parse(fs.readFileSync(TOPICS, "utf8"));
const problems = [];
for (const topic of cfg.topics) {
  let s = fm("Matrix topic: " + topic.title, { topic: topic.slug });
  s += topic.intro + "\n\nExact wording from Matrix Document A, grouped for navigation; the group headings are curated aids and carry no disposition. " + (topic.inventory ? "Dispositions (binding, governing, open, deferred, outside) are in `" + topic.inventory + "`. " : "") + "Rows marked **[ANNOTATED]** show the Matrix annotation beneath the row.\n\n" + REGEN + "\n";
  const used = new Set();
  for (const g of topic.groups) {
    s += "## " + g.name + "\n\n";
    const rows = [];
    for (const it of g.items) {
      let found = [];
      if (typeof it === "number") found = numbered.filter((r) => r.num === it);
      else if (it.contains) found = allRows.filter((r) => r.num === null && (it.section ? r.sec.id === it.section : true) && new RegExp(it.contains, "i").test(r.text));
      else if (it.from !== undefined) found = numbered.filter((r) => r.num >= it.from && r.num <= it.to);
      else if (it.category) found = allRows.filter((r) => r.sec.kind === "cat" && r.sec.id === String(it.category));
      if (found.length === 0) problems.push("topic " + topic.slug + ", group " + g.name + ": no row for " + JSON.stringify(it));
      for (const r of found) { if (used.has(r) === false) { used.add(r); rows.push(r); } }
    }
    for (const r of rows) { s += rowLine(r) + "\n" + annotationBlock(r); }
    s += "\n";
  }
  const sel = topic.others || {};
  const pick = (arr) => arr.filter((x) => (sel.sections || []).includes(x.sec) && (sel.regex === undefined || new RegExp(sel.regex, "i").test(x.text)));
  const ob = pick(docB), oc = pick(docC), od = pick(docD);
  s += "## Deferred, removed, revised and open items (Documents B, C, D) for this topic\n\n";
  for (const [name, arr] of [["Document B (deferred)", ob], ["Document C (removed or revised)", oc], ["Document D (open)", od]]) {
    if (arr.length === 0) continue;
    s += "**" + name + "**\n\n" + arr.map((x) => "(Category " + x.sec + ") " + x.text).join("\n") + "\n\n";
  }
  outputs["CC_Matrix Topic - " + topic.fileTitle + ".md"] = s;
}
if (problems.length) { console.error("TOPIC PROBLEMS:\n" + problems.join("\n")); process.exit(2); }

// ---- write or check ----
fs.mkdirSync(OUT, { recursive: true });
let stale = [];
for (const [name, content] of Object.entries(outputs)) {
  const p = path.join(OUT, name);
  const cur = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
  if (CHECK) { if (cur !== content) stale.push(name); }
  else if (cur !== content) { fs.writeFileSync(p, content); console.log("wrote " + path.relative(ROOT, p)); }
}
if (CHECK) {
  if (stale.length) { console.log("STALE (regenerate with: node scripts/build-matrix-reference.mjs):\n  " + stale.join("\n  ")); process.exit(1); }
  console.log("UP TO DATE: " + Object.keys(outputs).length + " reference files match Matrix Documents A to D and the topics file (source " + SOURCE_HASH + ").");
} else console.log("Done: " + numbered.length + " numbered + " + (allRows.length - numbered.length) + " unnumbered rows; B " + docB.length + ", C " + docC.length + ", D " + docD.length + " items; source " + SOURCE_HASH + ".");
