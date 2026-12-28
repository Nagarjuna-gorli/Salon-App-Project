"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  addBooking,
  clearBookingDraft,
  getBookingNote,
  getCart,
  getSelectedSlot,
  getServices,
  getUser,
  saveBookingNote,
  saveBookingReturnTo,
} from "../../../lib/store";
import type { SelectedSlot, Service } from "../../../lib/types";
import { Button, Card, SiteNav } from "../../../components/ui";

export default function ReviewPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [cart, setCart] = useState<string[]>([]);
  const [slot, setSlot] = useState<SelectedSlot | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const refresh = () => {
    const ids: string[] = getCart();
    const chosenSlot: SelectedSlot | null = getSelectedSlot();
    const all = getServices();
    setServices(all.filter((service: Service) => ids.includes(service.id)));
    setCart(ids);
    setSlot(chosenSlot);
    setNote(getBookingNote());
  };
  useEffect(() => {
    // Load the booking draft from browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  const total = services.reduce((sum, service) => sum + service.price, 0);
  const duration = services.reduce((sum, service) => sum + service.duration, 0);
  const confirm = async () => {
    const user = getUser();
    if (!user) {
      saveBookingReturnTo("/book/review");
      router.push("/login");
      return;
    }
    if (!slot) {
      setError("Please choose a slot again.");
      return;
    }
    try {
      const booking = await addBooking({
        customerName: user.name,
        phone: user.phone,
        serviceIds: cart,
        date: slot.date,
        startTime: slot.slot,
        durationMin: duration,
        total,
        note,
        status: "pending",
      });
      clearBookingDraft();
      router.push(`/bookings/${booking.id}`);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not create the booking.",
      );
    }
  };
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-3xl px-4 pb-12 pt-7">
        <Link
          href="/book/slot"
          className="text-md font-semibold text-black cursor-pointer hover:text-[#81766d] "
        >
          ← Back to slots
        </Link>
        <h1 className="mt-3 font-serif text-4xl font-bold">Review & confirm</h1>
        {!slot ? (
          <Card className="mt-6 p-8 text-center">
            <p className="text-[#81766d]">No slot selected.</p>
            <Link href="/book/slot">
              <Button className="mt-4">Choose a slot</Button>
            </Link>
          </Card>
        ) : (
          <>
            <Card className="mt-6 divide-y divide-[#eee8df] p-5">
              <div className="pb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
                  Services
                </p>
                {services.map((service) => (
                  <div key={service.id} className="mt-3 flex justify-between">
                    <span className="font-semibold">{service.name}</span>
                    <span>₹{service.price}</span>
                  </div>
                ))}
              </div>
              <div className="py-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
                  Appointment
                </p>
                <p className="mt-3 font-serif text-xl font-bold">
                  {slot.slot} · {slot.date}
                </p>
                <p className="mt-1 text-sm text-[#81766d]">
                  {duration} minutes
                </p>
              </div>
              <div className="pt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
                  Total
                </p>
                <p className="mt-2 font-serif text-3xl font-bold">₹{total}</p>
              </div>
            </Card>
            <label className="mt-5 block text-sm font-semibold">
              Add a note
              <textarea
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  saveBookingNote(e.target.value);
                }}
                rows={4}
                placeholder="Any preferences for the stylist?"
                className="mt-2 w-full rounded-xl border border-[#ddd2c5] p-3 outline-none focus:border-[#b86b4b]"
              />
            </label>
            {error && (
              <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <Button className="mt-5 w-full" onClick={confirm}>
              Confirm booking · Pay at salon
            </Button>
          </>
        )}
      </main>
    </>
  );
}
