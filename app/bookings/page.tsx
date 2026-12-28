"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  saveBookingNote,
  saveCart,
  saveSelectedSlot,
  saveServicesReturnTo,
  getBookings,
  getServices,
  getUser,
  updateBookingStatus,
} from "../../lib/store";
import type { Booking, Customer, Service } from "../../lib/types";
import { Button, Card, SiteNav, StatusBadge, Toast } from "../../components/ui";

function MyBookingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"upcoming" | "past">(() =>
    searchParams.get("tab") === "past" ? "past" : "upcoming",
  );
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [user, setUser] = useState<Customer | null>(null);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(0);
  const refresh = () => {
    setBookings(getBookings());
    setServices(getServices());
    setUser(getUser());
  };
  useEffect(() => {
    // Load persisted customer bookings and keep them current across changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  useEffect(() => {
    if (searchParams.get("tab") === "past") {
      // Sync direct tab links with the locally selected tab.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTab("past");
    }
  }, [searchParams]);
  const own = bookings.filter(
    (booking) => user && booking.phone === user.phone,
  );
  const upcoming = own.filter(
    (booking) =>
      ["pending", "confirmed"].includes(booking.status) &&
      new Date(`${booking.date}T${booking.startTime}:00`).getTime() >= now,
  );
  const past = own.filter(
    (booking) =>
      !["pending", "confirmed"].includes(booking.status) ||
      new Date(`${booking.date}T${booking.startTime}:00`).getTime() < now,
  );
  const visible = tab === "upcoming" ? upcoming : past;
  const showToast = (message: string) => {
    setToast("");
    window.setTimeout(() => setToast(message), 0);
  };
  const cancel = (id: string) => {
    try {
      updateBookingStatus(id, "cancelled");
      showToast("Booking cancelled.");
      refresh();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not cancel booking.");
    }
  };
  const rebook = (booking: Booking) => {
    saveCart(booking.serviceIds);
    saveSelectedSlot(null);
    saveBookingNote("");
    saveServicesReturnTo("/bookings?tab=past");
    router.push("/services?rebook=1");
  };
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-4xl px-4 pb-12 pt-7">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-4xl font-bold">My bookings</h1>
          {user && (
            <Link href="/">
              <Button variant="secondary">New booking</Button>
            </Link>
          )}
        </div>
        {!user ? (
          <Card className="mt-6 p-8 text-center">
            <p className="text-[#81766d]">
              Sign in with your phone number to view your bookings.
            </p>
            <Link href="/login">
              <Button className="mt-4">Sign in</Button>
            </Link>
          </Card>
        ) : (
          <>
            <div className="mt-6 flex border-b border-[#e7dfd4]">
              {(["upcoming", "past"] as const).map((item) => (
                <button
                  key={item}
                  onClick={() => setTab(item)}
                  className={`px-5 py-3 text-sm font-bold capitalize ${tab === item ? "border-b-2 border-[#b86b4b] text-[#b86b4b]" : "text-[#81766d]"}`}
                >
                  {item}
                </button>
              ))}
            </div>
            {visible.length ? (
              <div className="mt-5 space-y-3">
                {visible.map((booking) => (
                  <Card key={booking.id} className="p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row">
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="font-serif text-xl font-bold">
                            {booking.date} · {booking.startTime}
                          </h2>
                          <StatusBadge status={booking.status} />
                        </div>
                        <p className="mt-2 text-sm text-[#81766d]">
                          {booking.serviceIds
                            .map(
                              (id: string) =>
                                services.find((service) => service.id === id)
                                  ?.name,
                            )
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          ₹{booking.total} · {booking.durationMin} min
                        </p>
                        {booking.rejectionReason && (
                          <p className="mt-2 text-sm text-red-600">
                            Reason: {booking.rejectionReason}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {tab === "upcoming" && (
                          <Button
                            variant="danger"
                            onClick={() => cancel(booking.id)}
                          >
                            Cancel
                          </Button>
                        )}
                        {tab === "past" && (
                          <Button
                            variant="secondary"
                            onClick={() => rebook(booking)}
                          >
                            Rebook
                          </Button>
                        )}
                        <Link href={`/bookings/${booking.id}`}>
                          <Button variant="secondary">Details</Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="mt-5 p-10 text-center text-[#81766d]">
                No {tab} bookings.
              </Card>
            )}
          </>
        )}
      </main>
      <Toast message={toast} onDismiss={() => setToast("")} />
    </>
  );
}

export default function MyBookingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-8">Loading bookings...</main>
      }
    >
      <MyBookingsContent />
    </Suspense>
  );
}
