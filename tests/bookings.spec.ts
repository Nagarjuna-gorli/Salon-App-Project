import { expect, test, type Page } from "@playwright/test";

const user = { phone: "9000000001", name: "Test Customer" };

type BookingFixture = {
  id: string;
  customerName: string;
  phone: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  durationMin: number;
  total: number;
  status: "confirmed" | "completed";
};

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

async function openBookings(page: Page, bookings: BookingFixture[]) {
  await page.goto("/");
  await page.evaluate(
    ({ customer, customerBookings }) => {
      localStorage.setItem("snipslot.seeded", "true");
      localStorage.setItem("snipslot.user", JSON.stringify(customer));
      localStorage.setItem(
        "snipslot.services",
        JSON.stringify([
          { id: "s1", name: "Classic Haircut", price: 300, duration: 30 },
          { id: "s2", name: "Premium Hair Spa", price: 800, duration: 60 },
          { id: "s3", name: "Beard Trim", price: 150, duration: 30 },
        ]),
      );
      localStorage.setItem(
        "snipslot.bookings",
        JSON.stringify(customerBookings),
      );
    },
    { customer: user, customerBookings: bookings },
  );
  await page.goto("/bookings");
}

function bookingFixtures(): BookingFixture[] {
  return [
    {
      id: "my-upcoming",
      customerName: user.name,
      phone: user.phone,
      serviceIds: ["s1"],
      date: dateOffset(1),
      startTime: "15:00",
      durationMin: 30,
      total: 300,
      status: "confirmed",
    },
    {
      id: "my-past",
      customerName: user.name,
      phone: user.phone,
      serviceIds: ["s3"],
      date: dateOffset(-1),
      startTime: "10:00",
      durationMin: 30,
      total: 150,
      status: "completed",
    },
    {
      id: "someone-elses-booking",
      customerName: "Other Customer",
      phone: "9000000002",
      serviceIds: ["s2"],
      date: dateOffset(1),
      startTime: "16:00",
      durationMin: 60,
      total: 800,
      status: "confirmed",
    },
  ];
}

test.describe("User bookings", () => {
  test("prompts guests to sign in", async ({ page }) => {
    await page.goto("/bookings");

    await expect(
      page.getByRole("heading", { name: "My bookings" }),
    ).toBeVisible();
    await expect(
      page.getByText("Sign in with your phone number to view your bookings."),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  });

  test("shows only the signed-in user's bookings in upcoming and past tabs", async ({
    page,
  }) => {
    await openBookings(page, bookingFixtures());

    await expect(page.getByText("Classic Haircut")).toBeVisible();
    await expect(page.getByText("Beard Trim")).toHaveCount(0);
    await expect(page.getByText("Premium Hair Spa")).toHaveCount(0);

    await page.getByRole("button", { name: "past" }).click();

    await expect(page.getByText("Beard Trim")).toBeVisible();
    await expect(page.getByText("Classic Haircut")).toHaveCount(0);
    await expect(page.getByText("Premium Hair Spa")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Rebook" })).toBeVisible();
  });

  test("shows empty states when the user has no bookings", async ({ page }) => {
    await openBookings(page, []);

    await expect(page.getByText("No upcoming bookings.")).toBeVisible();
    await page.getByRole("button", { name: "past" }).click();
    await expect(page.getByText("No past bookings.")).toBeVisible();
  });

  test("moves a cancelled booking from upcoming to past", async ({ page }) => {
    await openBookings(page, bookingFixtures());

    await page.getByRole("button", { name: "Cancel" }).click();

    await expect(page.getByText("Booking cancelled.")).toBeVisible();
    await expect(page.getByText("No upcoming bookings.")).toBeVisible();

    await page.getByRole("button", { name: "past" }).click();
    await expect(page.getByText("Classic Haircut")).toBeVisible();
    await expect(page.getByText("cancelled", { exact: true })).toBeVisible();
  });
});
