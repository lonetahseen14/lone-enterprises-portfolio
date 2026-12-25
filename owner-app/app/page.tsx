"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { readAlertPreferences } from "@/lib/preferences";
import {
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({ email, password });

      if (loginError) throw loginError;

      const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;

      if (!adminUid || data.user.id !== adminUid) {
        await supabase.auth.signOut();
        throw new Error("This account is not authorized to access the Owner App.");
      }

      router.replace(readAlertPreferences().defaultPage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f6f9] lg:grid lg:grid-cols-2">

      {/* LEFT BRANDING PANEL */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#102744] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#23834b]/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1">
            <Image src="/logo.png" alt="LONE ENTERPRISES logo" width={512} height={512} className="h-full w-full object-contain" />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-wide">
              LONE ENTERPRISES
            </h1>
            <p className="mt-1 text-xs tracking-[0.3em] text-green-300">
              OWNER MANAGEMENT
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-4 py-2 text-xs font-medium text-green-200">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            PRIVATE OWNER ACCESS
          </div>

          <h2 className="text-5xl font-bold leading-[1.15] xl:text-6xl">
            Your Business.
            <br />
            <span className="text-green-400">Your Control.</span>
          </h2>

          <p className="mt-7 max-w-md text-base leading-8 text-slate-300">
            A dedicated space to manage projects, partners, finances and
            business operations — all from one place.
          </p>

          <div className="mt-10 space-y-5">
            {[
              "Manage all business projects",
              "Monitor payments and expenses",
              "Stay updated with business activities",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 size={19} className="text-green-400" />
                <span className="text-sm text-slate-200">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 border-t border-white/10 pt-6">
          <p className="text-sm font-medium text-slate-300">
            ONE BUSINESS. ONE OWNER. COMPLETE CONTROL.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            © {new Date().getFullYear()} LONE ENTERPRISES. All rights reserved.
          </p>
        </div>
      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">

        <div className="w-full max-w-md">

          {/* MOBILE BRANDING */}
          <div className="mb-12 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-sm">
              <Image src="/logo.png" alt="LONE ENTERPRISES logo" width={512} height={512} className="h-full w-full object-contain" />
            </div>
            <div>
              <h1 className="font-bold text-[#142d4e]">
                LONE ENTERPRISES
              </h1>
              <p className="text-[10px] font-bold tracking-[0.25em] text-[#23834b]">
                OWNER APP
              </p>
            </div>
          </div>

          <div className="mb-9">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#e7eef6] text-[#142d4e]">
              <LockKeyhole size={23} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#23834b]">
              Welcome Back
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#142d4e] sm:text-4xl">
              Owner Sign In
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Sign in to access your private business dashboard.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">

            {/* EMAIL */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#26384d]">
                Email Address
              </label>

              <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4 transition focus-within:border-[#1d4772] focus-within:ring-4 focus-within:ring-blue-900/5">
                <Mail size={19} className="shrink-0 text-gray-400" />

                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent px-3 py-4 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-[#26384d]">
                  Password
                </label>
              </div>

              <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4 transition focus-within:border-[#1d4772] focus-within:ring-4 focus-within:ring-blue-900/5">
                <LockKeyhole size={19} className="shrink-0 text-gray-400" />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent px-3 py-4 text-sm text-gray-900 outline-none placeholder:text-gray-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="shrink-0 text-gray-400 transition hover:text-[#142d4e]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* LOGIN BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#142d4e] px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-[#142d4e]/10 transition hover:bg-[#1d4772] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}

              {!loading && (
                <ArrowRight
                  size={18}
                  className="transition group-hover:translate-x-1"
                />
              )}
            </button>
          </form>

          {/* SECURITY NOTICE */}
          <div className="mt-9 flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4">
            <ShieldCheck size={21} className="mt-0.5 shrink-0 text-[#23834b]" />

            <div>
              <p className="text-xs font-semibold text-[#142d4e]">
                Protected Owner Access
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                This application is exclusively intended for authorized
                LONE ENTERPRISES owner access.
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-gray-400">
            LONE ENTERPRISES · Official Owner Application
          </p>

        </div>
      </section>
    </main>
  );
}
