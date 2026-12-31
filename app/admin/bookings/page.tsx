"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import {
  getBookings,
  getServices,
  updateBookingStatus,
} from "../../../lib/store";
import type { Booking, Service } from "../../../lib/types";
import {
  Button,
  Drawer,
  Input,
  StatusBadge,
  Table,
  Toast,
} from "../../../components/ui";

function AdminBookingsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");
  const selectedId = params.get("id");
  const selected =
    bookings.find((booking) => booking.id === selectedId) || null;
  const refresh = () => {
    setBookings(getBookings());
    setServices(getServices());
  };
  useEffect(() => {
    // Load persisted browser data and keep it current across store changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  const openBooking = (id: string) => {
    const nextParams = new URLSearchParams(params.toString());
    nextParams.set("id", id);
    router.push(`/admin/bookings?${nextParams.toString()}`, { scroll: false });
  };
  const closeDrawer = () => {
    const nextParams = new URLSearchParams(params.toString());
    nextParams.delete("id");
    const query = nextParams.toString();
    router.replace(
      query ? `/admin/bookings?${query}` : "/admin/bookings",
      { scroll: false },
    );
  };
  const change = (id: string, next: string, rejectionReason = "") => {
    try {
      updateBookingStatus(id, next, rejectionReason);
      setToast(
        next === "confirmed" ? "Booking confirmed." : `Booking ${next}.`,
      );
      refresh();
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : "Could not update booking.");
    }
  };
  const visible = bookings
    .filter(
      (booking) =>
        (status === "all" || booking.status === status) &&
        (!date || booking.date === date) &&
        (!search ||
          booking.customerName.toLowerCase().includes(search.toLowerCase())),
    )
    .sort((a, b) =>
      `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
    );
  const rows = visible.map((booking) => (
    <tr key={booking.id} className="border-b border-[#eee8df] last:border-0">
      <td className="px-4 py-4">
        <button
          onClick={() => openBooking(booking.id)}
          className="cursor-pointer font-semibold text-[#4d443d] hover:text-[#b86b4b]"
        >
          {booking.customerName}
        </button>
        <p className="mt-1 text-xs text-[#81766d]">{booking.phone}</p>
      </td>
      <td className="px-4 py-4">
        {booking.date}
        <br />
        <span className="text-[#81766d]">{booking.startTime}</span>
      </td>
      <td className="px-4 py-4">
        {booking.serviceIds
          .map((id) => services.find((item) => item.id === id)?.name)
          .filter(Boolean)
          .join(", ")}
      </td>
      <td className="px-4 py-4">
        <StatusBadge status={booking.status} />
      </td>
      <td className="px-4 py-4 text-right">₹{booking.total}</td>
    </tr>
  ));
  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
            Appointments
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Bookings</h1>
        </div>
      </div>
      <div className="mt-6 flex items-end gap-3 rounded-2xl border border-[#e7dfd4] bg-white p-4">
        <Input
          label="Search customer"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name"
          className="w-64"
        />
        <Input
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-44"
        />
        <label className="block text-sm font-semibold text-[#4d443d]">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-2 h-11 w-44 rounded-xl border border-[#ddd2c5] bg-white px-3"
          >
            <option value="all">All statuses</option>
            {[
              "pending",
              "confirmed",
              "rejected",
              "cancelled",
              "completed",
              "no-show",
            ].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#e7dfd4] bg-white">
        <Table
          columns={["Customer", "Date & time", "Services", "Status", "Total"]}
          rows={
            rows.length ? (
              rows
            ) : (
              <tr>
                <td colSpan={5} className="p-10 text-center text-[#81766d]">
                  No bookings match these filters.
                </td>
              </tr>
            )
          }
        />
      </div>
      <Drawer
        open={!!selected}
        title='Booking'
        onClose={closeDrawer}
      >
        {selected && (
          <>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-bold uppercase text-[#81766d]">
                  Customer
                </p>
                <p className="mt-1 text-lg font-bold">
                  {selected.customerName}
                </p>
                <p className="text-[#81766d]">{selected.phone}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#81766d]">
                  Appointment
                </p>
                <p className="mt-1 font-bold">
                  {selected.date} · {selected.startTime}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#81766d]">
                  Services
                </p>
                <p className="mt-1">
                  {selected.serviceIds
                    .map(
                      (id) =>
                        services.find((item) => item.id === id)?.name,
                    )
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#81766d]">
                  Note
                </p>
                <p className="mt-1">{selected.note || "No note"}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#81766d]">
                  Status
                </p>
                <div className="mt-2">
                  <StatusBadge status={selected.status} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#81766d]">
                  History
                </p>
                {(selected.history || []).map((item, index) => (
                  <p key={index} className="mt-2 capitalize">
                    {item.status} · {new Date(item.at).toLocaleString()}
                  </p>
                ))}
              </div>
            </div>
            {selected.status === "pending" && (
              <div className="mt-6 space-y-3">
                <Button
                  className="w-full"
                  onClick={() => change(selected.id, "confirmed")}
                >
                  Accept booking
                </Button>
                <Input
                  label="Rejection reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason"
                />
                <Button
                  variant="danger"
                  className="w-full"
                  onClick={() => change(selected.id, "rejected", reason)}
                >
                  Reject booking
                </Button>
              </div>
            )}
            {selected.status === "confirmed" && (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button onClick={() => change(selected.id, "completed")}>
                  Complete
                </Button>
                <Button
                  variant="danger"
                  onClick={() => change(selected.id, "no-show")}
                >
                  No-show
                </Button>
              </div>
            )}
          </>
        )}
      </Drawer>
      <Toast message={toast} />
    </>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-[#81766d]">Loading bookings...</div>
      }
    >
      <AdminBookingsContent />
    </Suspense>
  );
}
