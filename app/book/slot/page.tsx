"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getBookings,
  getSchedule,
  getServices,
  getNextDates,
  rangesOverlap,
  timeToMinutes,
} from "../../../lib/store";
import { Button, SiteNav, Toast } from "../../../components/ui";
import type { Booking, Schedule, Service } from "../../../lib/types";

export default function SlotPage() {
  const router = useRouter();
  const [dates, setDates] = useState<
    Array<{ value: string; label: string }>
  >([]);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [cart, setCart] = useState<string[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [toast, setToast] = useState("");
  useEffect(() => {
    const nextDates = getNextDates();
    const selected: string[] = JSON.parse(
      sessionStorage.getItem("snipslot.cart") || "[]",
    );
    // Load the booking draft and persisted salon data from browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDates(nextDates);
    setDate(nextDates[0].value);
    setCart(selected);
    setServices(getServices());
    setSchedule(getSchedule());
    setBookings(getBookings());
  }, []);
  const slots: string[] = [];
  if (schedule && date) {
    for (
      let minutes = timeToMinutes(schedule.workingHours.start);
      minutes < timeToMinutes(schedule.workingHours.end);
      minutes += schedule.slotLength
    ) {
      slots.push(
        `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
      );
    }
  }
  const duration = services
    .filter((service) => cart.includes(service.id))
    .reduce((sum, service) => sum + service.duration, 0);
  const isUnavailable = (time: string) => {
    if (!schedule || schedule.holidays.includes(date)) return true;
    const start = timeToMinutes(time);
    const now = new Date();
    const slotDate = new Date(`${date}T${time}:00`);
    if (slotDate <= now) return true;
    const breakStart = timeToMinutes(schedule.break.start);
    const breakEnd = timeToMinutes(schedule.break.end);
    const end = start + duration;
    if (start < breakEnd && end > breakStart) return true;
    return bookings.some(
      (booking) =>
        ["pending", "confirmed"].includes(booking.status) &&
        booking.date === date &&
        rangesOverlap(booking.startTime, booking.durationMin, time, duration),
    );
  };
  const continueToReview = () => {
    if (!slot) return setToast("Please choose an available time.");
    sessionStorage.setItem("snipslot.slot", JSON.stringify({ date, slot }));
    router.push("/book/review");
  };
  if (!cart.length)
    return (
      <>
        <SiteNav />
        <main className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h1 className="font-serif text-3xl font-bold">
            Choose services first
          </h1>
          <Link href="/services" className="mt-5 inline-block">
            <Button>Browse services</Button>
          </Link>
        </main>
      </>
    );
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-4xl px-4 pb-12 pt-7">
        <Link href="/services" className="text-md font-semibold text-black cursor-pointer hover:text-[#81766d]">
          ← Back to services
        </Link>
        <h1 className="mt-3 font-serif text-4xl font-bold">Pick a slot</h1>
        <p className="mt-1 text-sm text-[#81766d]">
          Next 7 days · {duration} minute booking
        </p>
        <section className="mt-6">
          <h2 className="text-sm font-bold">Select date</h2>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
            {dates.map((item) => (
              <button
                key={item.value}
                onClick={() => {
                  setDate(item.value);
                  setSlot("");
                }}
                className={`min-w-28 rounded-xl border px-3 py-3 text-left ${date === item.value ? "border-[#b86b4b] bg-[#faf2ec]" : "border-[#e7dfd4] bg-white"}`}
              >
                <span className="block text-xs text-[#81766d]">
                  {item.label.split(",")[0]}
                </span>
                <span className="mt-1 block text-sm font-bold">
                  {item.label.split(",").slice(1).join(",").trim()}
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="mt-6">
          <h2 className="text-sm font-bold">Available times</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {slots.map((time) => {
              const unavailable = isUnavailable(time);
              return (
                <button
                  key={time}
                  disabled={unavailable}
                  onClick={() => setSlot(time)}
                  className={`h-12 rounded-xl border text-sm font-bold ${unavailable ? "border-[#eee8df] bg-[#f4f1ed] text-[#bbb3aa]" : slot === time ? "border-[#b86b4b] bg-[#b86b4b] text-white" : "border-[#ddd3c6] bg-white hover:border-[#b86b4b]"}`}
                >
                  {time}
                </button>
              );
            })}
          </div>
        </section>
        <div className="mt-8 flex justify-end">
          <Button onClick={continueToReview} disabled={!slot}>
            Review booking
          </Button>
        </div>
        <Toast message={toast} />
      </main>
    </>
  );
}
