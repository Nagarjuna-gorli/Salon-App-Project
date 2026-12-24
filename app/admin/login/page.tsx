"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { loginAdmin } from "../../../lib/store";
import { Button, Input } from "../../../components/ui";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const submit = () => {
    if (email !== "admin@snipslot.com" || password !== "admin123")
      return setError("Use the demo admin credentials.");
    loginAdmin();
    router.push("/admin");
  };
  return (
    <main className="admin-shell grid min-h-screen place-items-center bg-[#302923] px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-[#b86b4b] font-serif text-2xl text-white">
          S
        </div>
        <h1 className="mt-5 font-serif text-3xl font-bold">Admin login</h1>
        <p className="mt-1 text-sm text-[#81766d]">
          Manage SnipSlot from one place
        </p>
        <div className="mt-6 space-y-4">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@snipslot.com"
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="admin123"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button className="w-full" onClick={submit}>
            Sign in
          </Button>
        </div>
        <p className="mt-5 text-xs text-[#81766d]">
          admin@snipslot.com · admin123
        </p>
      </div>
    </main>
  );
}
