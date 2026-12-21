import { test, expect } from "@playwright/test";
test("owner session", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/today");
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Username").fill(process.env.OWNER_USERNAME!);
  await page.getByLabel("Password").fill(process.env.OWNER_PASSWORD!);
  await page.getByText("Sign in").click();
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  for (const width of [360, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByText("Daily rhythm")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 360) await page.screenshot({ path: ".local/mobile.png" });
    if (width === 1280) await page.screenshot({ path: ".local/today.png" });
  }
  await click('Day capsule')
  await expect(page.getByRole('dialog')).toContainText('Left today')
  await page.keyboard.press('Escape')
  await click('Focus mode')
  await click('Leave focus')
  await click("Capture");
  await page.getByLabel("Title").fill("Verify persistence 15m");
  await click("Save");
  await click("Tasks");
  await click("Pin Verify persistence");
  await expect(page.getByLabel("Unpin Verify persistence")).toBeVisible();
  await click("Complete Verify persistence");
  await click("Done");
  await expect(page.getByLabel("Reopen Verify persistence")).toBeVisible();
  await click("Habits");
  const log = page.locator('button[aria-label^="Log "]').first();
  await log.click();
  await expect(log).toHaveClass(/primary/);
  await expect(
    page.getByRole("status").filter({ hasText: "Saved" }),
  ).toBeVisible();
  await page.reload();
  await expect(log).toHaveClass(/primary/);
  await click("Settings");

  await page.getByText("Colours", { exact: true }).click();
  await page
    .locator("summary")
    .filter({ hasText: /^Accent ·/ })
    .click();
  await page.getByLabel("Accent", { exact: true }).fill("#facade");
  await page.getByText("Glass", { exact: true }).click();
  await page.getByLabel("Opacity value",{exact:true}).fill("0.91");
  await page.getByLabel("Opacity value",{exact:true}).blur();
  await click("Save theme");
  await expect(page.getByText("Theme saved", { exact: true })).toBeVisible();
  await page.reload();
  expect(await page.locator("#theme-vars").textContent()).toContain(
    "--accent:#facade",
  );
  expect(await page.locator("#theme-vars").textContent()).toContain(
    "--glass-opacity-effective:0.91",
  );
  await click("Settings");
  await click("Job Search");
  await click("Add application");
  const dialog = page.getByRole("dialog");
  const field = async (name: string, val: string) =>
    dialog.getByLabel(name, { exact: true }).fill(val);
  await field("Company", "Test lab");
  await field("Role", "Engineer");
  await click("Save record");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Engineer", { exact: true })).toBeVisible();
  await click("Study");
  await click("Log study time");
  await field("Minutes", "42");
  await click("Save record");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("42 min this week")).toBeVisible();
  await click("Finance");
  await click("Add transaction");
  await field("Category", "Sample");
  await field("Amount (₹)", "1234.56");
  await click("Save record");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("₹1,234.56 income")).toBeVisible();
  await click("RDR");
  await click("Add opportunity");
  await field("Name", "Test lead");
  await click("Save record");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Test lead")).toBeVisible();
  await click("Weekly Review");
  await click("Reflect on this week");
  await field("What moved me forward?", "Test reflection");
  await click("Save record");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.locator("details p").filter({ hasText: "Test reflection" }),
  ).toBeAttached();
  await click("Settings");
  await page.getByText("Preferences", { exact: true }).click();
  await expect(page.getByLabel("Username", { exact: true })).toHaveValue(
    "test-owner",
  );
  await page.getByLabel("Display name").fill("Smoke test");
  await click("Save preferences");
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await page.getByText("Data & backups").click();
  const download = page.waitForEvent("download");
  await click("Export backup");
  const backup = await (await download).path();
  const form = page.locator("details").filter({ hasText: "Data & backups" });
  await form.getByLabel("Current password").fill(process.env.OWNER_PASSWORD!);
  await form.getByLabel(/Type RESTORE/).fill("DELETE ALL");
  await click("Confirm replacement or deletion");
  await expect(
    page.getByText("Plan the week", { exact: true }).first(),
  ).toHaveCount(0);
  await expect(page.getByText("No open tasks right now.")).toBeVisible();
  await click("Settings");
  await page.getByText("Data & backups").click();
  await form.getByLabel("Restore file").setInputFiles(backup);
  await form.getByLabel("Current password").fill(process.env.OWNER_PASSWORD!);
  await form.getByLabel(/Type RESTORE/).fill("RESTORE");
  await click("Confirm replacement or deletion");
  await expect(page.getByText("Daily rhythm")).toBeVisible();
  await expect(log).toHaveClass(/primary/);
  await click("Settings");
  await page.getByText("Account", { exact: true }).click();
  await page.getByText("Sign out").click();
  await expect(page).toHaveURL(/login/);
});
