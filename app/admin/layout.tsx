"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getAdmin, logoutAdmin } from "../../lib/store";
import { useEffect, useState } from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const checkAdmin = () => {
      if (pathname !== "/admin/login" && !getAdmin())
        router.replace("/admin/login");
      else setReady(true);
    };
    // Reveal the protected layout after checking persisted admin auth.
    checkAdmin();
    window.addEventListener("focus", checkAdmin);
    window.addEventListener("snipslot-change", checkAdmin);
    return () => {
      window.removeEventListener("focus", checkAdmin);
      window.removeEventListener("snipslot-change", checkAdmin);
    };
  }, [pathname, router]);
  if (pathname === "/admin/login") return <>{children}</>;
  const nav = [
    ["/admin", "Dashboard"],
    ["/admin/bookings", "Bookings"],
    ["/admin/services", "Services"],
    ["/admin/schedule", "Schedule"],
  ];
  return (
    <>
      <div
        className="admin-shell min-h-screen bg-[#f7f5f2]"
        style={{ visibility: ready ? "visible" : "hidden" }}
        aria-hidden={!ready}
      >
        <aside className="fixed inset-y-0 left-0 w-64 border-r border-[#e5ded5] bg-[#302923] text-white">
          <div className="flex h-20 items-center gap-3 px-6">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#b86b4b] font-serif text-xl">
              S
            </span>
            <div>
              <p className="font-serif text-lg font-bold">SnipSlot</p>
              <p className="text-xs text-[#bdb3aa]">Salon Admin</p>
            </div>
          </div>
          <nav className="mt-5 space-y-1 px-3">
            {nav.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={`block rounded-xl px-4 py-3 text-sm font-semibold ${pathname === href ? "bg-[#b86b4b]" : "text-[#d8d0c8] hover:bg-white/10"}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <button
            onClick={() => {
              logoutAdmin();
              router.push("/admin/login");
            }}
            className="absolute bottom-5 left-6 text-lg text-[#cfc6be] cursor-pointer"
          >
            Sign out
          </button>
        </aside>
        <main className="ml-64 min-h-screen p-8">{children}</main>
      </div>
      {!ready && (
        <div className="fixed inset-0 z-10 grid place-items-center bg-[#f7f5f2] text-sm text-[#81766d]">
          Loading admin...
        </div>
      )}
    </>
  );
}
