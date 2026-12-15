import { readFileSync } from "node:fs";
const [out, label] = process.argv.slice(2);
for (const preset of ["mobile", "desktop"]) {
  const runs = [1, 2, 3].map((i) => JSON.parse(readFileSync(out + "/" + label + "-" + preset + "-" + i + ".json", "utf8")));
  const med = (f) => runs.map(f).sort((a, b) => a - b)[1];
  const c = (k) => med((j) => Math.round(j.categories[k].score * 100));
  const a = (k) => med((j) => j.audits[k].numericValue);
  console.log(label, preset, "perf", c("performance"), "a11y", c("accessibility"), "bp", c("best-practices"), "seo", c("seo"),
    "LCP", Math.round(a("largest-contentful-paint")) + "ms", "TBT", Math.round(a("total-blocking-time")) + "ms", "CLS", a("cumulative-layout-shift").toFixed(3),
    "perf runs", runs.map((j) => Math.round(j.categories.performance.score * 100)).join("/"));
}
