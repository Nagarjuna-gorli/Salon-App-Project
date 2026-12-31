"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clearBookingReturnTo,
  getBookingReturnTo,
  getCustomerByPhone,
  loginUser,
} from "../../lib/store";
import { Button, Input } from "../../components/ui";

const NAME_PATTERN = /^[A-Za-z ]+$/;

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [returnToReview, setReturnToReview] = useState(false);
  useEffect(() => {
    // Read the booking return path from browser session storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReturnToReview(getBookingReturnTo() === "/book/review");
  }, []);
  const updatePhone = (value: string) => {
    setPhone(value.replace(/\D/g, "").slice(0, 10));
    setVerified(false);
    setSavedName("");
    setName("");
    setError("");
  };
  const verifyOtp = () => {
    if (!/^\d{10}$/.test(phone))
      return setError("Enter a valid 10-digit phone number.");
    if (otp !== "1234") return setError("Enter the demo OTP 1234.");
    const customer = getCustomerByPhone(phone);
    setSavedName(customer?.name || "");
    setName(customer?.name || "");
    setVerified(true);
    setError("");
  };
  const continueToDashboard = () => {
    const customerName = savedName || name.trim();
    if (!verified) return setError("Verify your phone number first.");
    if (!customerName)
      return setError("Please enter your name to create your account.");
    if (!savedName && !NAME_PATTERN.test(customerName))
      return setError("Use letters only for your name.");
    loginUser(phone, customerName);
    const destination = getBookingReturnTo();
    clearBookingReturnTo();
    router.replace(destination === "/book/review" ? destination : "/");
  };
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f3ed] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[#ebe4da] bg-white p-7 shadow-xl">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#b86b4b] font-serif text-2xl text-white">
          S
        </div>
        <h1 className="mt-5 text-center font-serif text-3xl font-bold">
          Welcome to SnipSlot
        </h1>
        <p className="mt-2 text-center text-sm text-[#81766d]">
          Sign in or create your account
        </p>
        <div className="mt-7 space-y-4">
          <Input
            label="Phone number"
            autoComplete="off"
            inputMode="tel"
            maxLength={10}
            value={phone}
            onChange={(e) => updatePhone(e.target.value)}
            placeholder="9876543210"
          />
          <Input
            label="One-time password"
            autoComplete="off"
            inputMode="numeric"
            maxLength={4}
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 4));
              setVerified(false);
              setError("");
            }}
            placeholder="1234"
          />
          {verified &&
            (savedName ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs font-semibold text-emerald-700">
                  Welcome back
                </p>
                <p className="mt-1 font-semibold text-emerald-900">
                  {savedName}
                </p>
              </div>
            ) : (
              <Input
                label="Your name"
                autoComplete="off"
                value={name}
                onChange={(e) => {
                  const value = e.target.value;
                  setName(value);
                  setError(
                    value.trim() && !NAME_PATTERN.test(value.trim())
                      ? "Use letters only for your name."
                      : "",
                  );
                }}
                placeholder="Enter your name"
              />
            ))}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {verified ? (
            <Button className="w-full" onClick={continueToDashboard}>
              {savedName
                ? returnToReview
                  ? "Continue to booking"
                  : "Continue to dashboard"
                : "Create account & continue"}
            </Button>
          ) : (
            <Button className="w-full" onClick={verifyOtp}>
              Verify OTP
            </Button>
          )}
        </div>
        <p className="mt-5 text-center text-xs text-[#a0968d]">
          Demo OTP: 1234
        </p>
      </div>
    </main>
  );
}
