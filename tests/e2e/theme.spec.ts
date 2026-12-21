import { test, expect, type Page } from "@playwright/test";
async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(process.env.OWNER_USERNAME!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.OWNER_PASSWORD!);
  await page.getByText("Sign in").click();
  await expect(page.getByText("Daily rhythm")).toBeVisible();
}
test("autosave survives reload without pressing save", async ({
  page,
  browser,
}) => {
  await login(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Pine & Ember", { exact: true }).click();
  await page.getByText("Colours", { exact: true }).click();
  await page
    .locator("summary")
    .filter({ hasText: /^Accent ·/ })
    .click();
  await page.getByLabel("Accent", { exact: true }).fill("#22cc88");
  await page.getByText("Glass", { exact: true }).click();
  await page.getByLabel("Opacity value",{exact:true}).fill("0.92");
  await page.getByLabel("Opacity value",{exact:true}).blur();
  await expect(page.locator("section.studio")).toHaveAttribute(
    "data-dirty",
    "false",
  );
  const verify = async (p: Page) => {
    const css = await p.locator("head #theme-vars").textContent();
    expect(css).toContain("--accent:#22cc88");
    expect(css).toContain("--glass-opacity-effective:0.92");
    expect(css).toContain("--second:#f0abfc");
  };
  await page.reload();
  await verify(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Account", { exact: true }).click();
  await page.getByText("Sign out").click();
  await expect(page).toHaveURL(/login/);
  await login(page);
  await verify(page);
  const other = await browser.newPage();
  await login(other);
  await verify(other);
  await other.close();
});
