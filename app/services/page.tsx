"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import {
  clearBookingDraft,
  getCart,
  getServices,
  getServicesReturnTo,
  saveCart,
} from "../../lib/store";
import type { Service } from "../../lib/types";
import { Button, Card, SiteNav, Skeleton } from "../../components/ui";

function ServicesContent() {
  const router = useRouter();
  const params = useSearchParams();
  const selectedCategory = params.get("category")?.toLowerCase();
  const [services, setServices] = useState<Service[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const refresh = () => {
    const availableServices = getServices();
    const requestedIds: string[] = getCart();
    setServices(availableServices);
    setSelected(
      requestedIds.filter((id: string) =>
        availableServices.some(
          (service: Service) => service.id === id && service.active,
        ),
      ),
    );
    setLoaded(true);
  };
  useEffect(() => {
    // Load persisted services and the booking cart from browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  const toggle = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id];
    setSelected(next);
    saveCart(next);
  };
  const goBack = () => {
    const returnTo = getServicesReturnTo();
    clearBookingDraft();
    router.push(returnTo === "/bookings?tab=past" ? returnTo : "/");
  };
  const visible = services.filter(
    (service) =>
      service.active &&
      (!selectedCategory ||
        service.category.toLowerCase() === selectedCategory),
  );
  const total = services
    .filter((service) => selected.includes(service.id))
    .reduce((sum, service) => sum + service.price, 0);
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-7">
        <button
          onClick={goBack}
          className="text-md font-semibold text-black hover:underline hover:text-[#81766d] cursor-pointer"
        >
          ← Back
        </button>
        <h1 className="mt-3 font-serif text-4xl font-bold">Choose services</h1>
        <p className="mt-1 text-sm text-[#81766d]">
          Select one or more services
        </p>
        {!loaded ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-36" />
            ))}
          </div>
        ) : visible.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {visible.map((service) => (
              <Card
                key={service.id}
                className={`p-5 transition ${selected.includes(service.id) ? "border-[#b86b4b] ring-2 ring-[#b86b4b]/10" : ""}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
                      {service.category}
                    </span>
                    <h2 className="mt-1 font-serif text-xl font-bold">
                      {service.name}
                    </h2>
                    <p className="mt-2 text-sm text-[#81766d]">
                      {service.duration} min · ₹{service.price}
                    </p>
                  </div>
                  <button
                    onClick={() => toggle(service.id)}
                    aria-label={`Select ${service.name}`}
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${selected.includes(service.id) ? "border-[#b86b4b] bg-[#b86b4b] text-white" : "border-[#d7ccbf]"}`}
                  >
                    {selected.includes(service.id) ? "✓" : "+"}
                  </button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="mt-6 p-8 text-center text-[#81766d]">
            No services in this category.
          </Card>
        )}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e8e0d5] bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <div>
              <p className="text-xs text-[#81766d]">
                {selected.length} service{selected.length === 1 ? "" : "s"}
              </p>
              <p className="font-serif text-xl font-bold">₹{total}</p>
            </div>
            <Link href="/book/slot">
              <Button disabled={!selected.length}>Choose a slot</Button>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl p-8">Loading services...</main>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
