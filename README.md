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

Booking, service, schedule, login, and notification data is stored in browser `localStorage`. Open the customer site and admin panel in separate tabs to test cross-tab updates.
