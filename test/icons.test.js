import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL("../" + file, import.meta.url));
const icons = JSON.parse(read("public/manifest.webmanifest")).icons;

function checkIcon(src, size) {
  const bytes = read("public/" + src);
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}

test("installed icons match the manifest and include a dedicated maskable drawing", () => {
  for (const icon of icons) {
    const size = parseInt(icon.sizes, 10);
    assert.equal(icon.sizes, size + "x" + size);
    checkIcon(icon.src, size);
  }
  const find = (size, purpose) => icons.find(i =>
    i.sizes === size + "x" + size && i.purpose === purpose
  ).src;
  assert.ok(find(192, "any"));
  assert.notDeepEqual(read("public/" + find(512, "any")),
    read("public/" + find(512, "maskable")));
});

test("browser and home screen links point to correctly sized PNG files", () => {
  const html = read("index.html").toString();
  for (const [rel, size] of [["icon", 16], ["icon", 32], ["apple-touch-icon", 180]]) {
    const tag = html.match(/<link\b[^>]+>/g).find(link =>
      link.includes('rel="' + rel + '"') && link.includes('sizes="' + size + 'x' + size + '"')
    );
    assert.ok(tag, rel + " " + size);
    checkIcon(tag.match(/href="([^"]+)"/)[1], size);
  }
});
