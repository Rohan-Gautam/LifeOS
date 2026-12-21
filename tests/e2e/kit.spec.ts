import { test, expect } from "@playwright/test";
test("protected controls support keyboard selection", async ({ page }) => {
  await page.goto("/settings/kit");
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Username").fill(process.env.OWNER_USERNAME!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.OWNER_PASSWORD!);
  await page.getByText("Sign in").click();
  await page.waitForURL("**/today");
  await page.goto("/settings/kit");
  await page.getByText("Forest", { exact: true }).click();
  await page.getByRole("combobox").fill("oce");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Ocean", { exact: true })).toBeVisible();
  const knob = page.getByRole("slider", { name: "Dial" });
  await knob.press("ArrowUp");
  await expect(knob).toHaveAttribute("aria-valuenow", "51");
  await page.getByText("Choose date").click();
  await expect(page.getByRole("grid")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("grid")).toHaveCount(0);
});
