import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";
const baseURL = "http://localhost:3147";
process.env.DATABASE_URL = "test-only";
process.env.OWNER_USERNAME = "test-owner";
process.env.E2E_PASS ??= randomBytes(24).toString("hex");
process.env.OWNER_PASSWORD = process.env.E2E_PASS;
process.env.AUTH_SECRET = randomBytes(32).toString("hex");
process.env.TEST_DB = ".local/test-" + randomBytes(6).toString("hex");
export default defineConfig({
  workers: 1,
  use: { baseURL },
  webServer: {
    command:
      "npm run migrate && npm run seed && npm run migrate && npm run seed && npm start -- -p 3147 -H localhost",
    url: baseURL + "/login",
    timeout: 180000,
  },
});
