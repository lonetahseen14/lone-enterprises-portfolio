
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (loginError) throw loginError;

      const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;

      if (!adminUid || data.user.id !== adminUid) {
        await supabase.auth.signOut();
        throw new Error("This account is not authorized.");
      }

      router.replace("/admin");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6f9] px-4 py-10">

      <div className="w-full max-w-md">

        <div className="mb-6 text-center">
          <Image
            src="/logo.png"
            alt="LONE ENTERPRISES"
            width={90}
            height={90}
            className="mx-auto object-contain"
          />

          <h1 className="mt-3 text-2xl font-bold tracking-wide text-[#142d4e]">
            LONE ENTERPRISES
          </h1>

          <p className="mt-1 text-xs tracking-[0.2em] text-slate-500">
            CONTRACTOR & SUPPLIER
          </p>
        </div>

        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-[#142d4e] transition hover:bg-white hover:text-[#23834b]"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back to website
        </Link>

        <form
          onSubmit={handleLogin}
          className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9"
        >
          <div className="mb-7 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#142d4e]">
              <LockKeyhole size={24} />
            </div>

            <h2 className="text-2xl font-bold text-[#142d4e]">
              Admin Login
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Sign in to manage your business website.
            </p>
          </div>

          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Email Address
          </label>

          <div className="mb-5 flex items-center gap-3 rounded-md border border-slate-300 px-3 focus-within:border-[#23834b]">
            <Mail size={18} className="text-slate-400" />

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full bg-transparent py-3 text-sm text-slate-800 outline-none"
            />
          </div>

          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Password
          </label>

          <div className="mb-5 flex items-center gap-3 rounded-md border border-slate-300 px-3 focus-within:border-[#23834b]">
            <LockKeyhole size={18} className="text-slate-400" />

            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full bg-transparent py-3 text-sm text-slate-800 outline-none"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-[#142d4e]"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#142d4e] py-3 font-semibold text-white transition hover:bg-[#23834b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="mt-6 text-center text-xs text-slate-400">
            Authorized personnel only.
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          © {year ?? "2026"} LONE ENTERPRISES
        </p>
      </div>
    </main>
  );
}
