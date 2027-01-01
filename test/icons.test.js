import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = file => readFileSync(new URL("../" + file, import.meta.url));

function checkIcon(src, size) {
  const bytes = read("public/" + src);
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}

// The build checks that the installed icons are there and the right size. See src/frame/plugin.ts.
test("the maskable icon is a dedicated drawing", () => {
  assert.notDeepEqual(read("public/icon-512.png"), read("public/maskable-512.png"));
});

test("browser tab links point to correctly sized PNG files", () => {
  const html = read("index.html").toString();
  for (const [rel, size] of [["icon", 16], ["icon", 32]]) {
    const tag = html.match(/<link\b[^>]+>/g).find(link =>
      link.includes('rel="' + rel + '"') && link.includes('sizes="' + size + 'x' + size + '"')
    );
    assert.ok(tag, rel + " " + size);
    checkIcon(tag.match(/href="([^"]+)"/)[1], size);
  }
});
