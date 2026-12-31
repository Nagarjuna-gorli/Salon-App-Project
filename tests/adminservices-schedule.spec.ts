import { expect, test, type Page } from "@playwright/test";

async function signInAsAdmin(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "snipslot.admin",
      JSON.stringify({ email: "admin@snipslot.com" }),
    );
  });
  await page.goto("/admin");
  await expect(page).toHaveURL("/admin");
}

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

test.describe("Admin services and schedule", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsAdmin(page);
  });

  test("adds a service and saves its hidden or active status", async ({
    page,
  }) => {
    await page.goto("/admin/services");
    await expect(page.getByRole("heading", { name: "Services" })).toBeVisible();

    await page.getByRole("button", { name: "Add service" }).click();
    await page.getByLabel("Name").fill("Test Beard Treatment");
    await page.getByLabel("Category").selectOption("Beard");
    await page.getByLabel("Price (₹)").fill("550");
    await page.getByLabel("Duration (minutes)").fill("60");
    await page.getByRole("button", { name: "Save service" }).click();

    const serviceRow = page
      .getByRole("row")
      .filter({ hasText: "Test Beard Treatment" });
    await expect(serviceRow).toContainText("Beard");
    await expect(serviceRow).toContainText("₹550");
    await expect(serviceRow).toContainText("60 min");
    await expect(serviceRow.getByText("Active")).toBeVisible();

    await serviceRow.getByRole("button", { name: "Hide" }).click();
    await expect(serviceRow.getByText("Hidden")).toBeVisible();
    await page.reload();
    const hiddenServiceRow = page
      .getByRole("row")
      .filter({ hasText: "Test Beard Treatment" });
    await expect(hiddenServiceRow.getByText("Hidden")).toBeVisible();

    await hiddenServiceRow.getByRole("button", { name: "Show" }).click();
    await page.reload();
    const activeServiceRow = page
      .getByRole("row")
      .filter({ hasText: "Test Beard Treatment" });
    await expect(activeServiceRow.getByText("Active")).toBeVisible();
  });

  test("rejects a service duration that is not a multiple of 30", async ({
    page,
  }) => {
    await page.goto("/admin/services");
    await page.getByRole("button", { name: "Add service" }).click();
    await page.getByLabel("Name").fill("Duration Test Service");
    await page.getByLabel("Price (₹)").fill("400");
    await page.getByLabel("Duration (minutes)").fill("45");
    await page.getByRole("button", { name: "Save service" }).click();

    await expect(
      page.getByText("Duration must be a multiple of 30."),
    ).toBeVisible();
    await expect(
      page.getByRole("row").filter({ hasText: "Duration Test Service" }),
    ).toHaveCount(0);

    await page.getByLabel("Duration (minutes)").fill("60");
    await page.getByRole("button", { name: "Save service" }).click();
    await expect(
      page.getByRole("row").filter({ hasText: "Duration Test Service" }),
    ).toBeVisible();
  });

  test("saves working hours and adds or removes a holiday", async ({
    page,
  }) => {
    const holiday = dateOffset(10);
    await page.goto("/admin/schedule");
    await expect(
      page.getByRole("heading", { name: "Schedule settings" }),
    ).toBeVisible();

    await page.getByLabel("Opening time").fill("08:00");
    await page.getByLabel("Closing time").fill("20:00");
    await page.getByLabel("Break starts").fill("12:00");
    await page.getByLabel("Break ends").fill("13:00");
    await page.getByLabel("Add holiday").fill(holiday);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(
      page.getByRole("button", { name: `Remove ${holiday}` }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Schedule saved.")).toBeVisible();
    await page.reload();

    await expect(page.getByLabel("Opening time")).toHaveValue("08:00");
    await expect(page.getByLabel("Closing time")).toHaveValue("20:00");
    await expect(page.getByLabel("Break starts")).toHaveValue("12:00");
    await expect(page.getByLabel("Break ends")).toHaveValue("13:00");
    await expect(
      page.getByRole("button", { name: `Remove ${holiday}` }),
    ).toBeVisible();

    await page.getByRole("button", { name: `Remove ${holiday}` }).click();
    await page.getByRole("button", { name: "Save settings" }).click();
    await page.reload();
    await expect(
      page.getByRole("button", { name: `Remove ${holiday}` }),
    ).toHaveCount(0);
  });
});
