import { expect, test } from "@playwright/test";

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

test.describe("Booking notifications", () => {
  test("notifies the customer after booking a service", async ({ page }) => {
    const user = { phone: "9000000001", name: "Customer" };
    await page.goto("/");
    await page.waitForFunction(
      () => localStorage.getItem("snipslot.seeded") === "true",
    );
    await page.evaluate(
      ({ customer, appointmentDate }) => {
        localStorage.setItem("snipslot.user", JSON.stringify(customer));
        localStorage.setItem("snipslot.cart", JSON.stringify(["s1"]));
        localStorage.setItem(
          "snipslot.slot",
          JSON.stringify({ date: appointmentDate, slot: "09:00" }),
        );
      },
      { customer: user, appointmentDate: dateOffset(2) },
    );

    await page.goto("/book/review");
    await expect(
      page.getByRole("heading", { name: "Review & confirm" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Confirm booking · Pay at salon" })
      .click();
    await expect(page).toHaveURL(/\/bookings\/b\d+$/);

    await page.goto("/");
    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(
      page.getByText("Your booking request was submitted."),
    ).toBeVisible();

    const notifications = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("snipslot.notifications") || "[]"),
    );
    expect(notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          phone: user.phone,
          message: "Your booking request was submitted.",
          read: true,
        }),
      ]),
    );
  });

  test("notifies only the owner when an admin confirms a booking", async ({
    page,
  }) => {
    const user = { phone: "9000000001", name: "Notification Customer" };
    const otherUser = { phone: "9000000002", name: "Other Customer" };
    const bookingDate = dateOffset(2);
    const bookings = [
      {
        id: "notification-customer-booking",
        customerName: user.name,
        phone: user.phone,
        serviceIds: ["s1"],
        date: bookingDate,
        startTime: "15:00",
        durationMin: 30,
        total: 300,
        status: "pending",
        note: "",
        history: [{ status: "pending", at: new Date().toISOString() }],
      },
      {
        id: "other-customer-booking",
        customerName: otherUser.name,
        phone: otherUser.phone,
        serviceIds: ["s2"],
        date: bookingDate,
        startTime: "16:00",
        durationMin: 60,
        total: 800,
        status: "pending",
        note: "",
        history: [{ status: "pending", at: new Date().toISOString() }],
      },
    ];
    await page.goto("/");
    await page.waitForFunction(
      () => localStorage.getItem("snipslot.seeded") === "true",
    );
    await page.evaluate(
      ({ customer, customerBookings, otherCustomer }) => {
        localStorage.setItem("snipslot.user", JSON.stringify(customer));
        localStorage.setItem("snipslot.admin", JSON.stringify({ email: "admin@snipslot.com" }));
        localStorage.setItem("snipslot.bookings", JSON.stringify(customerBookings));
        localStorage.setItem(
          "snipslot.notifications",
          JSON.stringify([
            {
              id: "other-user-notification",
              bookingId: "other-customer-booking",
              phone: otherCustomer.phone,
              message: "Other customer's booking update",
              dedupeKey: "",
              at: new Date().toISOString(),
              read: false,
            },
          ]),
        );
      },
      { customer: user, customerBookings: bookings, otherCustomer: otherUser },
    );

    await page.goto("/admin/bookings");
    await expect(page.getByRole("heading", { name: "Bookings" })).toBeVisible();
    await page.getByRole("button", { name: user.name }).click();
    await page.getByRole("button", { name: "Accept booking" }).click();
    await expect(page.getByText("Booking confirmed.")).toBeVisible();

    await page.goto("/");
    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText("Booking confirmed", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Other customer's booking update"),
    ).toHaveCount(0);

    const notifications = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("snipslot.notifications") || "[]"),
    );
    const customerNotification = notifications.find(
      (notification: { bookingId: string }) =>
        notification.bookingId === "notification-customer-booking",
    );
    const otherCustomerNotification = notifications.find(
      (notification: { id: string }) =>
        notification.id === "other-user-notification",
    );
    expect(customerNotification).toMatchObject({
      phone: user.phone,
      message: "Booking confirmed",
      read: true,
    });
    expect(otherCustomerNotification).toMatchObject({
      phone: otherUser.phone,
      read: false,
    });
  });
});
