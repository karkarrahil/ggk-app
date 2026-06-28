import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";

const html = readFileSync(
  path.join(import.meta.dirname, "GGK Shift Tracker (standalone).html"),
  "utf8"
);

function grab(type) {
  const re = new RegExp(
    `<script type="__bundler/${type}">([\\s\\S]*?)</script>`
  );
  const m = re.exec(html);
  return m ? m[1] : null;
}

const manifestRaw = grab("manifest");
const templateRaw = grab("template");

const outDir = path.join(import.meta.dirname, "extracted");
mkdirSync(outDir, { recursive: true });

if (templateRaw) {
  const tpl = JSON.parse(templateRaw);
  writeFileSync(
    path.join(outDir, "__template.json"),
    JSON.stringify(tpl, null, 2)
  );
  console.log("template type:", typeof tpl);
}

const manifest = JSON.parse(manifestRaw);
const uuids = Object.keys(manifest);
console.log("assets:", uuids.length);

const index = [];
for (const uuid of uuids) {
  const entry = manifest[uuid];
  let bytes = Buffer.from(entry.data, "base64");
  if (entry.compressed) bytes = gunzipSync(bytes);
  // Prefer a sensible filename
  const name = entry.name || entry.path || uuid;
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "_");
  writeFileSync(path.join(outDir, safe), bytes);
  index.push({ uuid, name, mime: entry.mime, bytes: bytes.length });
}
writeFileSync(
  path.join(outDir, "_index.json"),
  JSON.stringify(index, null, 2)
);
console.log("done ->", outDir);
for (const e of index) console.log(`${e.bytes}\t${e.mime}\t${e.name}`);
