import { test, expect, type Page } from "@playwright/test";

async function openCategory(page: Page, category: string) {
    await page.getByRole("link")
        .filter({ has: page.getByRole("heading", { name: category, exact: true }) })
        .click();

    await expect(page).toHaveURL(`/services?category=${category.toLowerCase()}`);
    await expect(page.getByRole("heading", { name: "Choose services" })).toBeVisible();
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

async function selectHaircutAndSlot(page: Page) {
    await page.getByRole("link", { name: "view all" }).click();
    await page.getByRole("button", { name: "Select Classic Haircut" }).click();
    await page.getByRole("button", { name: "Choose a slot" }).click();

    const dateSection = page.locator("section").filter({
        has: page.getByRole("heading", { name: "Select date" }),
    });
    await dateSection.getByRole("button").nth(1).click();
    await page.getByRole("button", { name: "09:00", exact: true }).click();
    await page.getByRole("button", { name: "Review booking" }).click();
    await expect(page).toHaveURL("/book/review");
}

test.describe("users Slot Booking details", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/");
    });

    test("Display View all", async ({ page }) => {
        await expect(page.getByRole("link", { name: "view all" })).toBeVisible();

        await page.getByRole("link", { name: "view all" }).click();

        await expect(page).toHaveURL("/services");
        await expect(page.getByRole("heading", { name: "Choose services" })).toBeVisible();
    });

    test("opens all services when the user clicks the salon offer", async ({ page }) => {
        await page.getByRole("link", { name: /Discover our salon offers/ }).click();

        await expect(page).toHaveURL("/services");
        await expect(page.getByRole("heading", { name: "Choose services" })).toBeVisible();
    });

    test("shows only hair services", async ({ page }) => {
        await openCategory(page, "Hair");

        await expect(page.getByText("Classic Haircut")).toBeVisible();
        await expect(page.getByText("Premium Hair Spa")).toBeVisible();
        await expect(page.getByText("Fruit Facial")).toHaveCount(0);
        await expect(page.getByText("Face Cleanup")).toHaveCount(0);
        await expect(page.getByText("Beard Trim")).toHaveCount(0);
        await expect(page.getByText("Clean Shave")).toHaveCount(0);
    });

    test("shows only skin services", async ({ page }) => {
        await openCategory(page, "Skin");

        await expect(page.getByText("Fruit Facial")).toBeVisible();
        await expect(page.getByText("Face Cleanup")).toBeVisible();
        await expect(page.getByText("Classic Haircut")).toHaveCount(0);
        await expect(page.getByText("Premium Hair Spa")).toHaveCount(0);
        await expect(page.getByText("Beard Trim")).toHaveCount(0);
        await expect(page.getByText("Clean Shave")).toHaveCount(0);
    });

    test("shows only beard services", async ({ page }) => {
        await openCategory(page, "Beard");

        await expect(page.getByText("Beard Trim")).toBeVisible();
        await expect(page.getByText("Clean Shave")).toBeVisible();
        await expect(page.getByText("Classic Haircut")).toHaveCount(0);
        await expect(page.getByText("Premium Hair Spa")).toHaveCount(0);
        await expect(page.getByText("Fruit Facial")).toHaveCount(0);
        await expect(page.getByText("Face Cleanup")).toHaveCount(0);
    });

    test("asks the user to choose services before opening slots", async ({ page }) => {
        await page.goto("/book/slot");

        await expect(page.getByRole("heading", { name: "Choose services first" })).toBeVisible();
        await expect(page.getByRole("link", { name: "Browse services" })).toBeVisible();
    });

    test("lets a signed-in user book an available slot", async ({ page }) => {
        await page.evaluate(() => {
            localStorage.setItem(
                "snipslot.user",
                JSON.stringify({ phone: "9000000001", name: "Test Customer" }),
            );
        });

        await page.getByRole("link", { name: "view all" }).click();
        await page.getByRole("button", { name: "Select Classic Haircut" }).click();
        await page.getByRole("button", { name: "Choose a slot" }).click();

        await expect(page.getByRole("heading", { name: "Pick a slot" })).toBeVisible();
        await expect(page.getByText("Next 7 days · 30 minute booking")).toBeVisible();
        await expect(page.getByRole("button", { name: "Review booking" })).toBeDisabled();

        const dateSection = page.locator("section").filter({
            has: page.getByRole("heading", { name: "Select date" }),
        });
        await dateSection.getByRole("button").nth(1).click();

        await expect(page.getByRole("button", { name: "13:00", exact: true })).toBeDisabled();
        await page.getByRole("button", { name: "09:00", exact: true }).click();
        await page.getByRole("button", { name: "Review booking" }).click();

        await expect(page).toHaveURL("/book/review");
        await expect(page.getByRole("heading", { name: "Review & confirm" })).toBeVisible();
        await expect(page.locator("main").getByText("Classic Haircut").first()).toBeVisible();
        await expect(page.getByText(/09:00 · \d{4}-\d{2}-\d{2}/)).toBeVisible();
        await expect(page.getByText("30 minutes")).toBeVisible();
        await expect(page.getByText("₹300").first()).toBeVisible();

        await page.getByRole("button", { name: "Confirm booking · Pay at salon" }).click();

        await expect(page).toHaveURL(/\/bookings\/b\d+$/);
        await expect(page.locator("main").getByText("Classic Haircut").first()).toBeVisible();
        await expect(page.locator("main").getByText("09:00", { exact: true }).first()).toBeVisible();
        await expect(page.locator("main").getByText("pending", { exact: true }).first()).toBeVisible();
    });

    test("rejects a slot that becomes booked before confirmation", async ({ page }) => {
        const user = { phone: "9000000001", name: "Test Customer" };
        const bookingDate = dateOffset(1);
        await page.waitForFunction(
            () => localStorage.getItem("snipslot.seeded") === "true",
        );
        await page.evaluate((customer) => {
            localStorage.setItem("snipslot.user", JSON.stringify(customer));
            localStorage.setItem("snipslot.bookings", JSON.stringify([]));
        }, user);

        await page.getByRole("link", { name: "view all" }).click();
        await page.getByRole("button", { name: "Select Classic Haircut" }).click();
        await page.getByRole("button", { name: "Choose a slot" }).click();
        const dateSection = page.locator("section").filter({
            has: page.getByRole("heading", { name: "Select date" }),
        });
        await dateSection.getByRole("button").nth(1).click();
        await page.getByRole("button", { name: "09:00", exact: true }).click();
        await page.getByRole("button", { name: "Review booking" }).click();

        await page.evaluate((competingBooking) => {
            localStorage.setItem(
                "snipslot.bookings",
                JSON.stringify([competingBooking]),
            );
        }, {
            id: "another-customer-booking",
            customerName: "Another Customer",
            phone: "9000000002",
            serviceIds: ["s1"],
            date: bookingDate,
            startTime: "09:00",
            durationMin: 30,
            total: 300,
            status: "confirmed",
        });

        await page.getByRole("button", { name: "Confirm booking · Pay at salon" }).click();

        await expect(
            page.getByText("This slot was just booked, pick another."),
        ).toBeVisible();
        await expect(page).toHaveURL("/book/review");
        const bookings = await page.evaluate(() =>
            JSON.parse(localStorage.getItem("snipslot.bookings") || "[]"),
        );
        expect(bookings).toHaveLength(1);
        expect(bookings[0]).toMatchObject({
            id: "another-customer-booking",
            phone: "9000000002",
        });
    });

    test("returns a guest to booking confirmation after signing in", async ({ page }) => {
        await selectHaircutAndSlot(page);
        await expect(page.getByRole("heading", { name: "Review & confirm" })).toBeVisible();
        await expect(page.getByText(/09:00 · \d{4}-\d{2}-\d{2}/)).toBeVisible();

        await page.getByRole("button", { name: "Confirm booking · Pay at salon" }).click();

        await expect(page).toHaveURL("/login");
        await expect(page.getByRole("heading", { name: "Welcome to SnipSlot" })).toBeVisible();
        await page.getByLabel("Phone number").fill("9876543210");
        await page.getByLabel("One-time password").fill("1234");
        await page.getByRole("button", { name: "Verify OTP" }).click();
        await expect(page.getByText("Welcome back")).toBeVisible();
        await page.getByRole("button", { name: "Continue to booking" }).click();

        await expect(page).toHaveURL("/book/review");
        await expect(page.getByRole("heading", { name: "Review & confirm" })).toBeVisible();
        await expect(page.locator("main").getByText("Classic Haircut").first()).toBeVisible();
        await expect(page.getByText(/09:00 · \d{4}-\d{2}-\d{2}/)).toBeVisible();
        await expect(page.getByRole("button", { name: "Confirm booking · Pay at salon" })).toBeVisible();

        await page.getByRole("button", { name: "Confirm booking · Pay at salon" }).click();
        await expect(page).toHaveURL(/\/bookings\/b\d+$/);
        await expect(page.locator("main").getByText("Classic Haircut").first()).toBeVisible();
    });

    test("shows an admin's booking rejection only to that customer", async ({ page }) => {
        const user = { phone: "9000000001", name: "Nani" };
        const bookings = [
            {
                id: "user-pending-slot",
                customerName: user.name,
                phone: user.phone,
                serviceIds: ["s1"],
                date: dateOffset(1),
                startTime: "15:00",
                durationMin: 30,
                total: 300,
                status: "pending",
                note: "",
                history: [{ status: "pending", at: new Date().toISOString() }],
            },
            {
                id: "other-user-pending-slot",
                customerName: "Other Customer",
                phone: "9000000002",
                serviceIds: ["s2"],
                date: dateOffset(1),
                startTime: "16:00",
                durationMin: 60,
                total: 800,
                status: "pending",
                note: "",
                history: [{ status: "pending", at: new Date().toISOString() }],
            },
        ];
        await page.waitForFunction(
            () => localStorage.getItem("snipslot.seeded") === "true",
        );
        await page.evaluate(
            ({ customer, customerBookings }) => {
                localStorage.setItem("snipslot.user", JSON.stringify(customer));
                localStorage.setItem("snipslot.bookings", JSON.stringify(customerBookings));
                localStorage.setItem(
                    "snipslot.admin",
                    JSON.stringify({ email: "admin@snipslot.com" }),
                );
            },
            { customer: user, customerBookings: bookings },
        );

        await page.goto("/admin/bookings");
        await expect(page.getByRole("heading", { name: "Bookings" })).toBeVisible();
        await page.getByLabel("Search customer").fill(user.name);
        await page.getByRole("button", { name: user.name }).click();
        await page.getByLabel("Rejection reason").fill("Stylist unavailable");
        await page.getByRole("button", { name: "Reject booking" }).click();
        await expect(page.getByText("Booking rejected.")).toBeVisible();

        await page.goto("/bookings");
        await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
        await expect(page.getByText("No upcoming bookings.")).toBeVisible();
        await page.getByRole("button", { name: "past" }).click();
        await expect(page.getByText("Classic Haircut")).toBeVisible();
        await expect(page.getByText("rejected", { exact: true })).toBeVisible();
        await expect(page.getByText("Reason: Stylist unavailable")).toBeVisible();
        await expect(page.getByText("Other Customer")).toHaveCount(0);
        await expect(page.getByText("Premium Hair Spa")).toHaveCount(0);
    });
});