
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";
import type { Notification } from "../lib/types";
import {
  getNotifications,
  markNotificationsRead,
  sendDueReminders,
} from "../lib/store";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}) {
  const variants: Record<string, string> = {
    primary: "bg-[#b86b4b] text-white hover:bg-[#9f593d]",
    secondary:
      "border border-[#ded4c8] bg-white text-[#3d352f] hover:bg-[#f8f5f1]",
    danger: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  };

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({
  label,
  error,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  className?: string;
}) {
  return (
    <label
      className={`block text-sm font-semibold text-[#4d443d] ${className}`}
    >
      {label}

      <input
        className="mt-2 h-11 w-full rounded-xl border border-[#ddd2c5] bg-white px-3 font-normal outline-none transition focus:border-[#b86b4b] focus:ring-2 focus:ring-[#b86b4b]/15"
        {...props}
      />

      {error && (
        <span className="mt-1 block text-xs font-normal text-red-600">
          {error}
        </span>
      )}
    </label>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    confirmed: "bg-emerald-50 text-emerald-700",
    rejected: "bg-red-50 text-red-700",
    cancelled: "bg-zinc-100 text-zinc-600",
    completed: "bg-blue-50 text-blue-700",
    "no-show": "bg-violet-50 text-violet-700",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${styles[status] || "bg-zinc-100 text-zinc-600"}`}
    >
      {status}
    </span>
  );
}

export function Card({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-[#ebe4da] bg-white ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-xl bg-[#eee8df] ${className}`} />
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#26211d]/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold">{title}</h2>

          <button
            onClick={onClose}
            className="text-2xl leading-none text-[#777069]"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-[#26211d]/30"
        onClick={onClose}
      />

      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold">{title}</h2>

          <button
            onClick={onClose}
            className="text-2xl"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {children}
      </aside>
    </>
  );
}

export function Toast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!message) {
      // The toast visibility is synchronized with its external message prop.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(false);
      return;
    }

    setVisible(true);

    const timer = window.setTimeout(() => {
      setVisible(false);
      onDismissRef.current?.();
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message || !visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-60 -translate-x-1/2 rounded-xl bg-[#302923] px-4 py-3 text-sm font-semibold text-white shadow-xl"
    >
      {message}
    </div>
  );
}

export function Table({
  columns,
  rows,
}: {
  columns: string[];
  rows: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-760px border-collapse text-left text-sm">
        <thead>
          <tr>
            {columns.map((column: string) => (
              <th
                key={column}
                className="border-b border-[#eee8df] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#82786f]"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

// =====================================
// SITE NAVIGATION
// =====================================

export function SiteNav() {
  const [reminderToast, setReminderToast] = useState("");

  useEffect(() => {
    const checkReminders = () => {
      const reminders = sendDueReminders();

      if (reminders.length) {
        setReminderToast(reminders[0].message);
      }
    };

    checkReminders();

    const interval = window.setInterval(checkReminders, 15_000);

    window.addEventListener("focus", checkReminders);
    window.addEventListener("snipslot-change", checkReminders);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkReminders);
      window.removeEventListener("snipslot-change", checkReminders);
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#ebe4da] bg-[#fffdf9]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">

          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#b86b4b] font-serif text-lg text-white">
              S
            </span>

            <span className="font-serif text-xl font-bold text-[#302923]">
              SnipSlot
            </span>
          </Link>

          <nav className="flex items-center gap-3 text-xs font-semibold sm:gap-4 sm:text-sm">

            <Link
              href="/bookings"
              className="text-[#62584f] hover:text-[#b86b4b]"
            >
              My bookings
            </Link>

            <NotificationBell />

          </nav>
        </div>
      </header>

      <Toast
        message={reminderToast}
        onDismiss={() => setReminderToast("")}
      />
    </>
  );
}

// =====================================
// NOTIFICATION BELL
// =====================================

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);

  const bellRef = useRef<HTMLDivElement>(null);

  function refresh() {
    setItems(getNotifications());
  }

  // Load notifications
  useEffect(() => {
    // Load persisted notifications and refresh them when storage changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();

    const onChange = () => refresh();

    window.addEventListener("focus", onChange);
    window.addEventListener("snipslot-change", onChange);

    return () => {
      window.removeEventListener("focus", onChange);
      window.removeEventListener("snipslot-change", onChange);
    };
  }, []);

  // Close when clicking anywhere outside
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        bellRef.current &&
        !bellRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Close when pressing Escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const unread = items.filter((item) => !item.read).length;

  return (
    <div ref={bellRef} className="relative">

      {/* Notification Button */}
      <button
        onClick={() => {
          const nextOpen = !open;

          setOpen(nextOpen);

          if (nextOpen) {
            markNotificationsRead();
            refresh();
          }
        }}
        className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[#e7dfd4] bg-white text-lg"
        aria-label="Notifications"
        aria-expanded={open}
      >
        🔔

        {unread > 0 && (
          <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-[#c55d46]" />
        )}
      </button>

      {/* Notification Dropdown */}
      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#e7dfd4] bg-white p-3 shadow-xl">

          <p className="mb-2 px-2 text-sm font-bold">
            Notifications
          </p>

          {items.length ? (
            items.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="rounded-xl px-2 py-2 text-sm text-[#62584f] hover:bg-[#faf7f2]"
              >
                {item.message}
              </div>
            ))
          ) : (
            <p className="px-2 py-4 text-sm text-[#92887e]">
              No notifications yet
            </p>
          )}

        </div>
      )}
    </div>
  );
}
