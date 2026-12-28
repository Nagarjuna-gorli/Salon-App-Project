"use client";

import { useEffect, useState } from "react";
import { getServices, saveService } from "../../../lib/store";
import type { Service, ServiceForm } from "../../../lib/types";
import { Button, Modal, Input, Table, Toast } from "../../../components/ui";

const blank: ServiceForm = {
  id: "",
  name: "",
  category: "Hair",
  price: 0,
  duration: 30,
  image: "",
  active: true,
};

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ServiceForm>(blank);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const refresh = () => setServices(getServices());
  useEffect(() => {
    // Load persisted services from browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("snipslot-change", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("snipslot-change", refresh);
    };
  }, []);
  const edit = (service: Service) => {
    setForm({ ...service });
    setError("");
    setOpen(true);
  };
  const save = () => {
    if (!form.name.trim()) return setError("Name is required.");
    if (!Number(form.price) || Number(form.price) <= 0)
      return setError("Price must be above 0.");
    if (!Number(form.duration) || Number(form.duration) % 30 !== 0)
      return setError("Duration must be a multiple of 30.");
    saveService({
      ...form,
      id: form.id || `s${Date.now()}`,
      price: Number(form.price),
      duration: Number(form.duration),
    });
    refresh();
    setOpen(false);
    setToast("Service saved.");
  };
  const toggle = (service: Service) => {
    saveService({ ...service, active: !service.active });
    refresh();
    setToast(service.active ? "Service hidden." : "Service shown.");
  };
  const rows = services.map((service) => (
    <tr key={service.id} className="border-b border-[#eee8df] last:border-0">
      <td className="px-4 py-4 font-semibold">{service.name}</td>
      <td className="px-4 py-4">{service.category}</td>
      <td className="px-4 py-4">₹{service.price}</td>
      <td className="px-4 py-4">{service.duration} min</td>
      <td className="px-4 py-4">
        <span
          className={`rounded-full px-2 py-1 text-xs font-bold ${service.active ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}
        >
          {service.active ? "Active" : "Hidden"}
        </span>
      </td>
      <td className="px-4 py-4 text-right">
        <button
          onClick={() => edit(service)}
          className="mr-3 text-sm font-bold text-[#b86b4b]"
        >
          Edit
        </button>
        <button
          onClick={() => toggle(service)}
          className="text-sm font-bold text-[#81766d]"
        >
          {service.active ? "Hide" : "Show"}
        </button>
      </td>
    </tr>
  ));
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b86b4b]">
            Menu
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold">Services</h1>
        </div>
        <Button className="cursor-pointer"
          onClick={() => {
            setForm(blank);
            setError("");
            setOpen(true);
          }}
        >
          Add service
        </Button>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#e7dfd4] bg-white">
        <Table
          columns={[
            "Name",
            "Category",
            "Price",
            "Duration",
            "Status",
            "Actions",
          ]}
          rows={rows}
        />
      </div>
      <Modal
        open={open}
        title={form.id ? "Edit service" : "Add service"}
        onClose={() => setOpen(false)}
      >
        <div className="space-y-4">
          <Input
            label="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <label className="block text-sm font-semibold">
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-2 h-11 w-full rounded-xl border border-[#ddd2c5] px-3"
            >
              <option>Hair</option>
              <option>Skin</option>
              <option>Beard</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Price (₹)"
              type="number"
              min="1"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <Input
              label="Duration (minutes)"
              type="number"
              step="30"
              value={form.duration}
              onChange={(e) =>
                setForm({ ...form, duration: e.target.value })
              }
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button className="w-full cursor-pointer" onClick={save}>
            Save service
          </Button>
        </div>
      </Modal>
      <Toast message={toast} />
    </>
  );
}
