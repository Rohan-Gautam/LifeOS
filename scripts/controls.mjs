import { readFileSync, readdirSync } from "node:fs";
for (const path of readdirSync("src", { recursive: true })) {
  if (
    !path.endsWith(".tsx") ||
    path.replaceAll("\\", "/").includes("components/ui/")
  )
    continue;
  if (
    /<select\b|<input\b[^>]*\btype\s*=\s*\{?["'](?:date|time|range|color)["']/.test(
      readFileSync("src/" + path, "utf8"),
    )
  )
    throw Error("Use the control kit in " + path);
}
