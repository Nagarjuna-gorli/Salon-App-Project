import { expect, test, type Page } from "@playwright/test";

async function seedAdminSession(page: Page) {
  await page.addInitScript(() => {
    if (!window.location.hostname) return;
    localStorage.setItem(
      "snipslot.admin",
      JSON.stringify({ email: "admin@snipslot.com" }),
    );
  });
  await page.goto("/admin");
  await expect(page).toHaveURL("/admin");

  await page.goto("/admin/bookings");
  await expect(
    page.getByRole("heading", { name: "Bookings" }),
  ).toBeVisible();
}

test.describe("Admin bookings", () => {
  test.beforeEach(async ({ page }) => {
    await seedAdminSession(page);
  });

  test("searches and filters bookings by customer, date, and status", async ({
    page,
  }) => {
    const search = page.getByLabel("Search customer");
    const date = page.getByLabel("Date");
    const status = page.getByLabel("Status");

    await search.fill("Anita");
    await expect(page.getByText("Anita Rao")).toBeVisible();
    await expect(page.getByText("Ravi Kumar")).toHaveCount(0);

    await date.fill("2026-12-23");
    await expect(
      page.getByText("No bookings match these filters."),
    ).toBeVisible();

    await search.fill("");
    await date.fill("2026-12-24");
    await status.selectOption("pending");
    await expect(page.getByText("Anita Rao")).toBeVisible();
    await expect(page.getByText("Vikram Shah")).toHaveCount(0);
  });

  test("accepts a pending booking", async ({ page }) => {
    const customerButton = page.getByRole("button", { name: "Anita Rao" });
    await expect(customerButton).toHaveCSS("cursor", "pointer");
    await customerButton.click();
    await expect(
      page.getByRole("heading", { name: "Booking", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Accept booking" })).toBeVisible();

    await page.getByRole("button", { name: "Accept booking" }).click();

    await expect(page.getByText("Booking confirmed.")).toBeVisible();
    const anitaRow = page.getByRole("row").filter({ hasText: "Anita Rao" });
    await expect(anitaRow.getByText("confirmed", { exact: true })).toBeVisible();
  });

  test("rejects a pending booking and saves the reason", async ({ page }) => {
    await page.getByRole("button", { name: "Anita Rao" }).click();
    await page.getByLabel("Rejection reason").fill("Stylist unavailable");
    await page.getByRole("button", { name: "Reject booking" }).click();

    await expect(page.getByText("Booking rejected.")).toBeVisible();
    const anitaRow = page.getByRole("row").filter({ hasText: "Anita Rao" });
    await expect(anitaRow.getByText("rejected", { exact: true })).toBeVisible();

    const rejectedBooking = await page.evaluate(() => {
      const bookings = JSON.parse(
        window.localStorage.getItem("snipslot.bookings") || "[]",
      );
      return bookings.find((booking: { id: string }) => booking.id === "b102");
    });
    expect(rejectedBooking).toMatchObject({
      status: "rejected",
      rejectionReason: "Stylist unavailable",
    });
  });
});
