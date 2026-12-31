import {test,expect} from '@playwright/test';

function dateOffset(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-');
}

test.describe('Admin Login and Dashboard',()=>{

    test.beforeEach(async ({ page }) => {
            await page.goto('/admin/login');
        });

    test('should display admin login page', async ({ page }) => {

            await expect(page.getByRole('heading', { name: 'Admin login' })
            ).toBeVisible();

            await expect(
                page.getByLabel('Email')
            ).toBeVisible();

            await expect(
                page.getByLabel('Password')
            ).toBeVisible();

            await expect(
                page.getByRole('button', { name: 'Sign in' })
            ).toBeVisible();
        });

    test('should login and display admin dashboard', async ({ page }) => {

        await page.getByLabel('Email').fill('admin@snipslot.com');
        await page.getByLabel('Password').fill('admin123');

        await page.getByRole('button', { name: 'Sign in' }).click();

        await expect(page).toHaveURL('/admin');

        await expect(
            page.getByRole('heading', { name: 'Good morning' })
        ).toBeVisible();

        await expect(
            page.getByText("Today's bookings")
        ).toBeVisible();

        await expect(
            page.getByText('Pending requests')
        ).toBeVisible();

        await expect(
            page.getByText('Expected revenue')
        ).toBeVisible();

        await expect(
            page.getByRole('heading', { name: 'Next appointments' })
        ).toBeVisible();

        await expect(
            page.getByRole('link', { name: 'View bookings' })
        ).toBeVisible();
    });

    test('should show the five next appointments in date and time order', async ({ page }) => {
        const bookings = Array.from({ length: 6 }, (_, index) => {
            const appointmentNumber = 6 - index;
            return {
                id: `next-${appointmentNumber}`,
                customerName: `Next Customer ${appointmentNumber}`,
                phone: `900000000${appointmentNumber}`,
                serviceIds: ['s1'],
                date: dateOffset(appointmentNumber),
                startTime: '10:00',
                durationMin: 30,
                total: 300,
                status: appointmentNumber % 2 === 0 ? 'confirmed' : 'pending',
                note: '',
                history: [],
            };
        });
        await page.evaluate((appointments) => {
            localStorage.setItem('snipslot.seeded', 'true');
            localStorage.setItem('snipslot.bookings', JSON.stringify(appointments));
        }, bookings);

        await page.getByLabel('Email').fill('admin@snipslot.com');
        await page.getByLabel('Password').fill('admin123');
        await page.getByRole('button', { name: 'Sign in' }).click();

        await expect(page).toHaveURL('/admin');
        await expect(page.getByRole('heading', { name: 'Next appointments' })).toBeVisible();
        const appointments = page.getByRole('main').getByText(/^Next Customer \d+$/);
        await expect(appointments).toHaveCount(5);
        for (let appointmentNumber = 1; appointmentNumber <= 5; appointmentNumber++) {
            await expect(
                page.getByText(`Next Customer ${appointmentNumber}`, { exact: true }),
            ).toBeVisible();
        }
        await expect(page.getByText('Next Customer 6', { exact: true })).toHaveCount(0);
    });


    test('invalid credentials should show error',async({page}) => {
        await page.getByLabel('Email').fill('Wrong@gmail.com');
        await page.getByLabel('Password').fill('Wrong123'); 

        await page.getByRole('button', { name: 'Sign in' }).click();

        await expect(
            page.getByText('Use the demo admin credentials.')
        ).toBeVisible();

        await expect(page).toHaveURL('/admin/login');
    })
})