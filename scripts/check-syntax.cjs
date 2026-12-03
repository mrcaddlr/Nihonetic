"use strict";

const fs = require("node:fs");
const path = require("node:path");

const htmlPath = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptPattern = new RegExp("<script\\b[^>]*>([\\s\\S]*?)<\\/script>", "gi");
const scripts = [...html.matchAll(scriptPattern)];

if (scripts.length === 0) {
  throw new Error("index.html does not contain an inline application script.");
}

for (let index = 0; index < scripts.length; index++) {
  new Function(scripts[index][1]);
}

console.log("Validated " + scripts.length + " inline script(s) in index.html.");
