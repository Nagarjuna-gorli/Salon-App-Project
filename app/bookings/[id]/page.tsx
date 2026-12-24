"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { useCallback, useEffect, useState } from "react";
import {
  getBookings,
  getServices,
  updateBookingStatus,
} from "../../../lib/store";
import type { Booking, Service } from "../../../lib/types";
import {
  Button,
  Card,
  SiteNav,
  StatusBadge,
  Toast,
} from "../../../components/ui";

function BookingStatusContent() {
  const params = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [toast, setToast] = useState("");
  const refresh = useCallback(() => {
    setBooking(
      getBookings().find((item: Booking) => item.id === params.id) || null,
    );
    setServices(getServices());
  }, [params.id]);
  useEffect(() => {
    // Load persisted booking data and keep it current across store changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, [params.id, refresh]);
  const showToast = (message: string) => {
    setToast("");
    window.setTimeout(() => setToast(message), 0);
  };
  const cancel = () => {
    if (!booking) return;
    try {
      updateBookingStatus(booking.id, "cancelled");
      showToast("Booking cancelled.");
      refresh();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not cancel booking.");
    }
  };
  if (!booking)
    return (
      <>
        <SiteNav />
        <main className="mx-auto max-w-2xl px-4 py-16 text-center">
          <h1 className="font-serif text-3xl font-bold">Booking not found</h1>
          <Link href="/bookings">
            <Button className="mt-5">View my bookings</Button>
          </Link>
        </main>
      </>
    );
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-2xl px-4 pb-12 pt-7">
        <Link href="/bookings" className="text-md font-semibold text-black cursor-pointer hover:text-[#81766d] ">
          ← My bookings
        </Link>
        <Card className="mt-5 p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#81766d]">
                Book {booking.id}
              </p>
              <h1 className="mt-2 font-serif text-3xl font-bold">
                {booking.date}
              </h1>
              <p className="mt-1 text-xl font-semibold">{booking.startTime}</p>
            </div>
            <StatusBadge status={booking.status} />
          </div>
          <div className="mt-6 border-t border-[#eee8df] pt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
              Services
            </p>
            {booking.serviceIds.map((id: string) => {
              const service = services.find((item) => item.id === id);
              return service ? (
                <p key={id} className="mt-2 font-semibold">
                  {service.name}
                </p>
              ) : null;
            })}
            <p className="mt-3 text-sm text-[#81766d]">
              {booking.durationMin} minutes · Pay ₹{booking.total} at salon
            </p>
          </div>
          {booking.note && (
            <p className="mt-5 rounded-xl bg-[#f8f5f1] p-3 text-sm">
              Note: {booking.note}
            </p>
          )}
          <div className="mt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[#81766d]">
              Status history
            </p>
            {(booking.history || []).map((item, index) => (
              <div key={index} className="mt-2 flex items-center gap-2 text-sm">
                <span className="h-2 w-2 rounded-full bg-[#b86b4b]" />
                <span className="font-semibold capitalize">{item.status}</span>
                <span className="text-[#81766d]">
                  {new Date(item.at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
          {["pending", "confirmed"].includes(booking.status) && (
            <Button variant="danger" className="mt-6 w-full" onClick={cancel}>
              Cancel booking
            </Button>
          )}
        </Card>
      </main>
      <Toast message={toast} onDismiss={() => setToast("")} />
    </>
  );
}

export default function BookingStatusPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-2xl p-8">Loading booking...</main>
      }
    >
      <BookingStatusContent />
    </Suspense>
  );
}
