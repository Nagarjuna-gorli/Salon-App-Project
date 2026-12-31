"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getBookings } from "../../lib/store";
import type { Booking } from "../../lib/types";
import { Card, StatusBadge } from "../../components/ui";

export default function DashboardPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [today, setToday] = useState("");
  const refresh = () => setBookings(getBookings());
  useEffect(() => {
    // Load persisted browser bookings and keep the dashboard current.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(new Date().toISOString().slice(0, 10));
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  const seededToday = bookings.filter((booking) => booking.date === today);
  const todayDisplay = seededToday.length
    ? seededToday
    : bookings
        .filter((booking) => ["pending", "confirmed"].includes(booking.status))
        .sort((a, b) =>
          `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
        )
        .slice(0, 5);
  const pending = bookings.filter(
    (booking) => booking.status === "pending",
  ).length;
  const revenue = todayDisplay
    .filter((booking) => ["confirmed", "completed"].includes(booking.status))
    .reduce((sum, booking) => sum + booking.total, 0);
  const next = [...todayDisplay]
    .sort((a, b) =>
      `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
    )
    .slice(0, 5);
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
            Overview
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Good morning</h1>
        </div>
        <Link
          href="/admin/bookings"
          className="rounded-xl bg-[#b86b4b] px-4 py-3 text-sm font-bold text-white"
        >
          View bookings
        </Link>
      </div>
      <div className="mt-7 grid grid-cols-3 gap-5">
        <Card className="p-5">
          <p className="text-sm text-[#81766d]">Today&apos;s bookings</p>
          <p className="mt-2 font-serif text-4xl font-bold">
            {seededToday.length}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-[#81766d]">Pending requests</p>
          <p className="mt-2 font-serif text-4xl font-bold">{pending}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-[#81766d]">Expected revenue</p>
          <p className="mt-2 font-serif text-4xl font-bold">₹{revenue}</p>
        </Card>
      </div>
      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-[#eee8df] px-5 py-4">
          <h2 className="font-serif text-xl font-bold">Next appointments</h2>
        </div>
        {next.length ? (
          next.map((booking) => (
            <div
              key={booking.id}
              className="flex items-center justify-between border-b border-[#f1ede7] px-5 py-4 last:border-0"
            >
              <div>
                <p className="font-semibold">{booking.customerName}</p>
                <p className="mt-1 text-sm text-[#81766d]">
                  {booking.date} · {booking.startTime}
                </p>
              </div>
              <StatusBadge status={booking.status} />
            </div>
          ))
        ) : (
          <p className="p-8 text-center text-[#81766d]">
            No appointments scheduled.
          </p>
        )}
      </Card>
    </>
  );
}
