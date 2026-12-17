// Writes icons.json: every Material Design Icon (Pictogrammers, @mdi/svg) as
// name -> SVG path. The backend sends the frontend only the icons the config
// names, so the frontend bundle stays small.
import { readFileSync, writeFileSync } from "node:fs";

const dir = "node_modules/@mdi/svg";
const icons = {};
for (const { name } of JSON.parse(readFileSync(`${dir}/meta.json`, "utf8"))) {
  const svg = readFileSync(`${dir}/svg/${name}.svg`, "utf8");
  icons[name] = svg.match(/ d="([^"]+)"/)[1];
}
writeFileSync("icons.json", JSON.stringify(icons));
