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
  cart: "snipslot.cart",
  slot: "snipslot.slot",
  bookingNote: "snipslot.bookingNote",
  bookingReturnTo: "snipslot.returnTo",
  servicesReturnTo: "snipslot.servicesReturnTo",
};

export const SLOT_LENGTH_MIN = 30;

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

function removeMany(keys) {
  if (typeof window === "undefined") return;
  keys.forEach((key) => window.localStorage.removeItem(key));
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

export async function addBooking(booking) {
  initStore();
  if (typeof navigator === "undefined" || !navigator.locks)
    throw new Error(
      "Your browser cannot safely submit bookings. Please use a browser with Web Locks support.",
    );

  return navigator.locks.request(
    "snipslot:booking-create",
    { mode: "exclusive" },
    () => {
      const bookings = getBookings();
      if (
        !isSlotAvailable(
          booking.date,
          booking.startTime,
          booking.durationMin,
          getSchedule(),
          bookings,
        )
      )
        throw new Error("This slot was just booked, pick another.");
      const record = {
        ...booking,
        id: booking.id || `b${Date.now()}`,
        status: "pending",
        history: [{ status: "pending", at: new Date().toISOString() }],
      };
      write(KEYS.bookings, [...bookings, record]);
      addNotification("Your booking request was submitted.", record.id);
      return record;
    },
  );
}

export function updateBookingStatus(id, status, reason = "") {
  const bookings = getBookings();
  const item = bookings.find((booking) => booking.id === id);
  if (!item) throw new Error("Booking not found.");

  const allowed = {
    pending: ["confirmed", "rejected", "cancelled"],
    confirmed: ["cancelled", "completed", "no-show"],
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
  removeMany([KEYS.cart]);
}

export function getCart() {
  initStore();
  return read(KEYS.cart, []);
}

export function saveCart(cart) {
  initStore();
  write(KEYS.cart, cart);
  return cart;
}

export function getSelectedSlot() {
  initStore();
  return read(KEYS.slot, null);
}

export function saveSelectedSlot(slot) {
  initStore();
  write(KEYS.slot, slot);
  return slot;
}

export function getBookingNote() {
  initStore();
  return read(KEYS.bookingNote, "");
}

export function saveBookingNote(note) {
  initStore();
  write(KEYS.bookingNote, note);
  return note;
}

export function getBookingReturnTo() {
  initStore();
  return read(KEYS.bookingReturnTo, "");
}

export function saveBookingReturnTo(path) {
  initStore();
  write(KEYS.bookingReturnTo, path);
}

export function clearBookingReturnTo() {
  removeMany([KEYS.bookingReturnTo]);
}

export function getServicesReturnTo() {
  initStore();
  return read(KEYS.servicesReturnTo, "");
}

export function saveServicesReturnTo(path) {
  initStore();
  write(KEYS.servicesReturnTo, path);
}

export function clearBookingDraft() {
  removeMany([
    KEYS.cart,
    KEYS.slot,
    KEYS.bookingNote,
    KEYS.bookingReturnTo,
    KEYS.servicesReturnTo,
  ]);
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

export function isSlotAvailable(
  date,
  startTime,
  durationMin,
  schedule,
  bookings,
  now = new Date(),
) {
  const isTime = (value) =>
    typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  if (
    !schedule ||
    !schedule.workingHours ||
    !schedule.break ||
    !isTime(schedule.workingHours.start) ||
    !isTime(schedule.workingHours.end) ||
    !isTime(schedule.break.start) ||
    !isTime(schedule.break.end) ||
    !Array.isArray(schedule.holidays) ||
    !Array.isArray(bookings) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !isTime(startTime) ||
    !Number.isInteger(durationMin) ||
    durationMin <= 0 ||
    durationMin % SLOT_LENGTH_MIN !== 0
  )
    return false;

  const start = timeToMinutes(startTime);
  const end = start + durationMin;
  const opening = timeToMinutes(schedule.workingHours.start);
  const closing = timeToMinutes(schedule.workingHours.end);
  const breakStart = timeToMinutes(schedule.break.start);
  const breakEnd = timeToMinutes(schedule.break.end);
  const appointment = new Date(`${date}T${startTime}:00`);
  const appointmentTime = appointment.getTime();
  const [year, month, day] = date.split("-").map(Number);

  if (
    !Number.isFinite(appointmentTime) ||
    appointment.getFullYear() !== year ||
    appointment.getMonth() + 1 !== month ||
    appointment.getDate() !== day ||
    !Number.isFinite(opening) ||
    !Number.isFinite(closing) ||
    !Number.isFinite(breakStart) ||
    !Number.isFinite(breakEnd) ||
    start < opening ||
    end > closing ||
    (start - opening) % SLOT_LENGTH_MIN !== 0 ||
    appointmentTime <= now.getTime() ||
    schedule.holidays.includes(date) ||
    (start < breakEnd && end > breakStart)
  )
    return false;

  return !bookings.some(
    (booking) =>
      ["pending", "confirmed"].includes(
        String(booking.status).toLowerCase(),
      ) &&
      booking.date === date &&
      rangesOverlap(
        booking.startTime,
        booking.durationMin,
        startTime,
        durationMin,
      ),
  );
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
