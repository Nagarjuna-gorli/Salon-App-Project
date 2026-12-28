# SnipSlot - Salon Booking App

A browser-only Next.js salon booking application built with App Router, React, Tailwind CSS, and localStorage.

## Mock logins

- User: any 10-digit phone number; OTP `1234`
- Admin: `admin@snipslot.com` / `admin123`

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Folder structure

- `app/` - public and `/admin` App Router pages
- `components/` - reusable UI components
- `lib/store.js` - all localStorage reads and writes
- `data/seed.json` - first-load seed data

Booking, service, schedule, login, notification, and booking-draft data is stored in browser `localStorage`. It survives app server restarts when opened at the same origin, unless the browser's site data is cleared. Open the customer site and admin panel in separate tabs to test cross-tab updates.

Availability is offered in 30-minute increments. Breaks, holidays, past times,
and pending or confirmed bookings are unavailable; the booking is checked
again under an exclusive Web Lock when submitted, preventing simultaneous
same-origin tabs from claiming the same slot. Customer and admin pages refresh
persisted data when their tab regains focus.
