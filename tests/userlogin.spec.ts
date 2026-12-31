import { expect, test } from "@playwright/test";

test.describe("User Login and dashboard", () => {
    
  test("should display the sign-in link", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "SnipSlot Salon" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "My bookings" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign in to book" }),
    ).toBeVisible();
  });



  test.describe("Login flow", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/login");
    });

    test("should display the user login page", async ({ page }) => {
      await expect(page.getByLabel("Phone number")).toBeVisible();
      await expect(page.getByLabel("One-time password")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Verify OTP" }),
      ).toBeVisible();
    });


    test("should login and show the user dashboard", async ({ page }) => {
      await page.getByLabel("Phone number").fill("9876543210");
      await page.getByLabel("One-time password").fill("1234");
      await page.getByRole("button", { name: "Verify OTP" }).click();

      await expect(page.getByText("Ravi Kumar", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Continue to dashboard" }).click();

      await expect(page).toHaveURL("/");
      await expect(
        page.getByText("Hi, Ravi Kumar", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "SnipSlot Salon" }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "My bookings" }),
      ).toBeVisible();
    });


    test("should create an account for a new user", async ({ page }) => {
      await page.getByLabel("Phone number").fill("6302813233");
      await page.getByLabel("One-time password").fill("1234");
      await page.getByRole("button", { name: "Verify OTP" }).click();

      await expect(page.getByLabel("Your name")).toBeVisible();

      await page.getByLabel("Your name").fill("Nagarjuna");

      const createAccountButton = page.getByRole("button", {
        name: "Create account & continue",
      });
      await expect(createAccountButton).toBeVisible();
      await createAccountButton.click();

      await expect(page).toHaveURL("/");
      await expect(
        page.getByText("Hi, Nagarjuna", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "My bookings" }),
      ).toBeVisible();

      const savedCustomer = await page.evaluate(() => {
        const customers = JSON.parse(
          window.localStorage.getItem("snipslot.customers") || "{}",
        );
        return customers["6302813233"] ?? null;
      });
      expect(savedCustomer).toEqual({
        phone: "6302813233",
        name: "Nagarjuna",
      });

      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page).toHaveURL("/login");
      await expect(page.getByLabel("Phone number")).toHaveValue("");
      await expect(page.getByLabel("One-time password")).toHaveValue("");
      await expect(page.getByLabel("Your name")).toHaveCount(0);
    });

    test("should recognize a saved new user without asking for their name", async ({ page }) => {
      await page.evaluate(() => {
        window.localStorage.setItem(
          "snipslot.customers",
          JSON.stringify({
            "6302813233": {
              phone: "6302813233",
              name: "Nagarjuna",
            },
          }),
        );
      });

      await page.getByLabel("Phone number").fill("6302813233");
      await page.getByLabel("One-time password").fill("1234");
      await page.getByRole("button", { name: "Verify OTP" }).click();

      await expect(page.getByText("Welcome back")).toBeVisible();
      await expect(page.getByText("Nagarjuna", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Your name")).toHaveCount(0);
      await page.getByRole("button", { name: "Continue to dashboard" }).click();

      await expect(page).toHaveURL("/");
      await expect(
        page.getByText("Hi, Nagarjuna", { exact: true }),
      ).toBeVisible();
    });

    test("need 10 digits for phone number", async ({page}) =>{
        await page.getByLabel("Phone number").fill("98765")

        await page.getByRole('button', {name: "Verify OTP"}).click()
        await expect(page.getByText("Enter a valid 10-digit phone number")
    ).toBeVisible();
    });

    test("need 4 digits for OTP ", async ({page}) =>{
        await page.getByLabel("Phone Number").fill("9876543219")
        await page.getByLabel("One-Time Password").fill("985")

        await page.getByRole('button', {name: "Verify OTP"}).click()
        await expect(page.getByText("Enter the demo OTP 1234.")
    ).toBeVisible();
    })

    test("Enter Letters For Name" , async ({page}) => {
        await page.getByLabel("Phone number").fill("6302813233");
      await page.getByLabel("One-time password").fill("1234");
      await page.getByRole("button", { name: "Verify OTP" }).click();

      await expect(page.getByLabel("Your name")).toBeVisible();
      await page.getByLabel("Your name").fill("122");
      await page
        .getByRole("button", { name: "Create account & continue" })
        .click();
      await expect(
        page.getByText("Use letters only for your name."),
      ).toBeVisible();
    })
  });
});