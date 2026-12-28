"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { initStore, getUser, logoutUser } from "../lib/store";
import type { Customer } from "../lib/types";
import { SiteNav, Card } from "../components/ui";

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<Customer | null>(null);
  useEffect(() => {
    const refresh = () => {
      initStore();
      setUser(getUser());
    };
    // Load the signed-in customer from browser storage.
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  const categories = [
    {
      name: "Hair",
      icon: "✂",
      description: "Cuts, styling and hair care",
      color: "bg-[#f2dfd4]",
    },
    {
      name: "Skin",
      icon: "✦",
      description: "Facials and skin treatments",
      color: "bg-[#dde8dc]",
    },
    {
      name: "Beard",
      icon: "◒",
      description: "Trims and grooming",
      color: "bg-[#dedcf0]",
    },
  ];
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <section className="mt-5 overflow-hidden rounded-3xl bg-[#302923] text-white sm:mt-8">
          <div className="grid sm:grid-cols-[1.4fr_1fr]">
            <div className="p-7 sm:p-10">
              <span className="text-xs font-bold uppercase tracking-[0.24em] text-[#ddbda6]">
                Welcome to
              </span>
              <h1 className="mt-3 font-serif text-4xl font-bold sm:text-5xl">
                SnipSlot Salon
              </h1>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#dcd4cc]">
                Open daily · 9:00 AM – 7:00 PM
              </p>
              {user ? (
                <div className="mt-6 flex items-center gap-3">
                  <span className="text-md text-[#e6ddd5]">
                    Hi, {user.name}
                  </span>
                  <button
                    onClick={() => {
                      logoutUser();
                      setUser(null);
                      router.replace("/login");
                    }}
                    className="inline-flex rounded-full bg-[#b86b4b] px-3 py-2 text-sm font-semibold text-white cursor-pointer hover:bg-[#9f593d] transition-color hover:underline "
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="mt-6 inline-flex h-11 items-center rounded-xl bg-[#b86b4b] px-5 text-sm font-bold"
                >
                  Sign in to book
                </Link>
              )}
            </div>
            <div className="hidden min-h-56 bg-[radial-gradient(circle_at_70%_30%,#c98b70_0,transparent_22%),linear-gradient(135deg,#b86b4b,#4c3b31)] sm:block" />
          </div>
        </section>
        <Link
          href="/services"
          className="mt-5 flex items-center justify-between gap-5 overflow-hidden rounded-2xl border border-[#ecd9c9] bg-[linear-gradient(110deg,#f6e8dc,#fbf3e8_58%,#e9eee4)] p-5 transition hover:shadow-md sm:mt-6 sm:px-7 sm:py-6"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a75e40]">
              A little something extra
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#302923] sm:text-2xl">
              Discover our salon offers
            </h2>
            <p className="mt-1 text-sm text-[#74685d]">
              Ask our team about current specials when you visit.
            </p>
          </div>
          <span
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/80 text-xl text-[#a75e40]"
            aria-hidden="true"
          >
            ✦
          </span>
        </Link>
        <section className="mt-8">
          <div className="flex items-start justify-between gap-3 sm:items-end">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b86b4b]">
                Our menu
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
                Choose a category
              </h2>
            </div>
            <Link
              href="/services"
              className="shrink-0 whitespace-nowrap text-md font-bold text-[#b86b4b] hover:underline hover:text-[#474646]"
            >
              View all →
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/services?category=${category.name.toLowerCase()}`}
              >
                <Card className="group h-full p-5 transition hover:-translate-y-1 hover:shadow-lg">
                  <div
                    className={`grid h-14 w-14 place-items-center rounded-2xl ${category.color} text-2xl`}
                  >
                    {category.icon}
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-bold">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-sm text-[#81766d]">
                    {category.description}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
