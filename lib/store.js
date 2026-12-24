import seed from "../data/seed.json";

const KEYS = {
  seed: "snipslot.seeded",
  services: "snipslot.services",
  bookings: "snipslot.bookings",
  customers: "snipslot.customers",
  schedule: "snipslot.schedule",
  user: "snipslot.user",
  admin: "snipslot.admin",
  notifications: "snipslot.notifications",
};

function read(key, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = window.localStorage.getItem(key);
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("snipslot-change"));
}

export function initStore() {
  if (typeof window === "undefined") return;
  if (!window.localStorage.getItem(KEYS.seed)) {
    write(KEYS.services, seed.services);
    write(KEYS.bookings, seed.bookings);
    write(KEYS.schedule, seed.schedule);
    write(KEYS.notifications, []);
    window.localStorage.setItem(KEYS.seed, "true");
  }
}

export function getServices() {
  initStore();
  return read(KEYS.services, seed.services);
}

export function saveService(service) {
  const services = getServices();
  const index = services.findIndex((item) => item.id === service.id);
  if (index >= 0) services[index] = service;
  else services.push({ ...service, id: service.id || `s${Date.now()}` });
  write(KEYS.services, services);
  return service;
}

export function getBookings() {
  initStore();
  return read(KEYS.bookings, seed.bookings);
}

export function addBooking(booking) {
  initStore();
  const bookings = getBookings();
  const held = ["pending", "confirmed"].includes(
    String(booking.status).toLowerCase(),
  );
  if (held) {
    const conflicts = bookings.some(
      (item) =>
        ["pending", "confirmed"].includes(item.status) &&
        item.date === booking.date &&
        rangesOverlap(
          item.startTime,
          item.durationMin,
          booking.startTime,
          booking.durationMin,
        ),
    );
    if (conflicts) throw new Error("This slot was just booked, pick another.");
  }
  const record = {
    ...booking,
    id: booking.id || `b${Date.now()}`,
    status: "pending",
    history: [{ status: "pending", at: new Date().toISOString() }],
  };
  write(KEYS.bookings, [...bookings, record]);
  addNotification("Your booking request was submitted.", record.id);
  return record;
}

export function updateBookingStatus(id, status, reason = "") {
  const bookings = getBookings();
  const item = bookings.find((booking) => booking.id === id);
  if (!item) throw new Error("Booking not found.");

  const allowed = {
    pending: ["confirmed", "rejected", "cancelled"],
    confirmed: ["rejected", "cancelled", "completed", "no-show"],
  };
  if (!allowed[item.status]?.includes(status))
    throw new Error("This status change is not allowed.");

  if (status === "cancelled") {
    const slot = new Date(`${item.date}T${item.startTime}:00`);
    if (slot.getTime() - Date.now() < 2 * 60 * 60 * 1000) {
      throw new Error(
        "Cancellation is not available within 2 hours of the appointment.",
      );
    }
  }

  const updated = {
    ...item,
    status,
    rejectionReason: status === "rejected" ? reason : item.rejectionReason,
    history: [
      ...(item.history || []),
      { status, at: new Date().toISOString(), reason },
    ],
  };
  write(
    KEYS.bookings,
    bookings.map((booking) => (booking.id === id ? updated : booking)),
  );
  if (status === "confirmed") addNotification("Booking confirmed", id);
  if (status === "rejected")
    addNotification(`Booking rejected${reason ? `: ${reason}` : ""}`, id);
  if (status === "completed")
    addNotification("Your appointment is complete.", id);
  return updated;
}

export function getSchedule() {
  initStore();
  return read(KEYS.schedule, seed.schedule);
}

export function saveSchedule(schedule) {
  write(KEYS.schedule, schedule);
  return schedule;
}

export function loginUser(phone, name) {
  const customers = read(KEYS.customers, {});
  const existingName = getCustomerByPhone(phone)?.name;
  const user = { phone, name: name || existingName || "Guest" };
  customers[phone] = user;
  write(KEYS.customers, customers);
  write(KEYS.user, user);
  return user;
}

export function getCustomerByPhone(phone) {
  if (!/^\d{10}$/.test(phone)) return null;
  const customers = read(KEYS.customers, {});
  if (customers[phone]?.name) return customers[phone];

  const currentUser = read(KEYS.user, null);
  if (currentUser?.phone === phone && currentUser.name) return currentUser;

  const booking = getBookings().find(
    (item) => item.phone === phone && item.customerName,
  );
  return booking ? { phone, name: booking.customerName } : null;
}

export function getUser() {
  initStore();
  return read(KEYS.user, null);
}

export function logoutUser() {
  if (typeof window !== "undefined") window.localStorage.removeItem(KEYS.user);
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event("snipslot-change"));
}

export function loginAdmin() {
  write(KEYS.admin, { email: "admin@snipslot.com" });
  return true;
}

export function getAdmin() {
  initStore();
  return read(KEYS.admin, null);
}

export function logoutAdmin() {
  if (typeof window !== "undefined") window.localStorage.removeItem(KEYS.admin);
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event("snipslot-change"));
}

export function getNotifications() {
  initStore();
  const user = read(KEYS.user, null);
  if (!user?.phone) return [];
  const bookings = getBookings();
  return read(KEYS.notifications, []).filter((notification) => {
    const booking = bookings.find((item) => item.id === notification.bookingId);
    const notificationPhone = notification.phone || booking?.phone;
    return notificationPhone === user.phone;
  });
}

export function addNotification(message, bookingId = "", dedupeKey = "") {
  const notifications = read(KEYS.notifications, []);
  if (
    dedupeKey &&
    notifications.some((notification) => notification.dedupeKey === dedupeKey)
  )
    return null;
  const booking = bookingId
    ? getBookings().find((item) => item.id === bookingId)
    : null;
  const user = read(KEYS.user, null);
  const phone = booking?.phone || user?.phone || "";
  const notification = {
    id: `n${Date.now()}`,
    message,
    bookingId,
    phone,
    dedupeKey,
    at: new Date().toISOString(),
    read: false,
  };
  write(KEYS.notifications, [notification, ...notifications].slice(0, 100));
  return notification;
}

export function sendDueReminders() {
  const user = read(KEYS.user, null);
  if (!user?.phone) return [];

  const now = Date.now();
  const reminders = [];
  for (const booking of getBookings()) {
    if (booking.phone !== user.phone || booking.status !== "confirmed")
      continue;
    const appointmentTime = new Date(
      `${booking.date}T${booking.startTime}:00`,
    ).getTime();
    const reminderDue = appointmentTime - 60 * 60 * 1000;
    if (now >= reminderDue && now < appointmentTime) {
      const notification = addNotification(
        "Reminder: your appointment is within 1 hour.",
        booking.id,
        `reminder:${booking.id}`,
      );
      if (notification) reminders.push(notification);
    }
  }
  return reminders;
}

export function markNotificationsRead() {
  const user = read(KEYS.user, null);
  if (!user?.phone) return;
  const bookings = getBookings();
  const notifications = read(KEYS.notifications, []).map((notification) => {
    const booking = bookings.find((item) => item.id === notification.bookingId);
    const notificationPhone = notification.phone || booking?.phone;
    return notificationPhone === user.phone
      ? { ...notification, read: true }
      : notification;
  });
  write(KEYS.notifications, notifications);
}

export function clearCart() {
  if (typeof window !== "undefined")
    window.sessionStorage.removeItem("snipslot.cart");
}

export function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function rangesOverlap(startA, durationA, startB, durationB) {
  const a = timeToMinutes(startA);
  const b = timeToMinutes(startB);
  return a < b + durationB && b < a + durationA;
}

export function getNextDates(count = 7) {
  const dates = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  for (let i = 0; i < count; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dates.push({
      value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      label: date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
    });
  }
  return dates;
}
