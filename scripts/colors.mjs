import { readdirSync, readFileSync } from "node:fs";
for (const path of readdirSync("src/components", { recursive: true }))
  if (
    /\.(tsx?|css)$/.test(path) &&
    /#[\da-f]{3,8}\b/i.test(readFileSync("src/components/" + path, "utf8"))
  )
    throw Error("Use theme tokens in " + path);
