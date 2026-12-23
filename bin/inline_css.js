// Runs last in the build, after PurgeCSS: puts this site's own stylesheets inside each page.
// A page used to be blank until three more files had arrived, which from GitHub's servers takes 0.25 s or more on a first
// visit. With the styles in the page itself, the first screen is drawn as soon as the page is there.
// The files in assets/css stay where they are; only the links to them in the pages are replaced.
const fs = require("fs");
const path = require("path");

const site = path.resolve(process.argv[2] || "_site");
const styles = new Map();

function style(name) {
  if (!styles.has(name)) {
    const file = path.join(site, "assets/css", name);
    if (!fs.existsSync(file)) return null;
    const css = fs
      .readFileSync(file, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/url\((["']?)\.\.\//g, "url($1/assets/")
      .replace(/\s*\n\s*/g, "\n")
      .trim();
    if (/<\/style/i.test(css)) throw new Error(`${name} cannot be placed in a page`);
    styles.set(name, css);
  }
  return styles.get(name);
}

let pages = 0;
for (const entry of fs.readdirSync(site, { recursive: true })) {
  if (!entry.endsWith(".html")) continue;
  const file = path.join(site, entry);
  const html = fs.readFileSync(file, "utf8");
  const out = html.replace(/<link rel="stylesheet" href="\/assets\/css\/([\w-]+\.css)(?:\?[^"]*)?">/g, (link, name) => {
    const css = style(name);
    return css === null ? link : `<style>${css}</style>`;
  });
  if (out === html) continue;
  fs.writeFileSync(file, out);
  pages += 1;
}
if (!pages) throw new Error("no page took its styles in: check the stylesheet links");
console.log(`Styles placed in ${pages} pages: ${[...styles].map(([n, c]) => `${n} ${Math.round(c.length / 1024)} KB`).join(", ")}`);
