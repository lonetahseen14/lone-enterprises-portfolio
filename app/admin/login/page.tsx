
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
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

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

      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath === "/owner" || requestedPath?.startsWith("/owner/") ? requestedPath : "/admin";
      router.replace(nextPath);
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

  async function handleForgotPassword() {
    if (!email.trim()) {
      setError("Enter your owner email address first.");
      return;
    }

    setResetLoading(true);
    setError("");

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });

    if (resetError) setError(resetError.message);
    else setResetSent(true);
    setResetLoading(false);
  }
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setYear(new Date().getFullYear()), 0);
    return () => window.clearTimeout(timer);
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
          onSubmit={(event) => {
            if (forgotMode) {
              event.preventDefault();
              void handleForgotPassword();
            } else {
              void handleLogin(event);
            }
          }}
          className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9"
        >
          <div className="mb-7 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#142d4e]">
              <LockKeyhole size={24} />
            </div>

            <h2 className="text-2xl font-bold text-[#142d4e]">
              {forgotMode ? "Reset password" : "Owner Login"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {forgotMode ? "We will email you a secure password reset link." : "Sign in to open your private business workspace."}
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

          {!forgotMode && <>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
            <div className="mb-2 flex items-center gap-3 rounded-md border border-slate-300 px-3 focus-within:border-[#23834b]">
              <LockKeyhole size={18} className="text-slate-400" />
              <input type={showPassword ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" className="w-full bg-transparent py-3 text-sm text-slate-800 outline-none" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-slate-400 hover:text-[#142d4e]" aria-label="Toggle password visibility">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            <div className="mb-5 text-right"><button type="button" onClick={() => { setForgotMode(true); setError(""); setResetSent(false); }} className="text-xs font-semibold text-green-700 hover:underline">Forgot password?</button></div>
          </>}

          {error && (
            <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {resetSent && <p role="status" className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-800">If this owner email is registered, a password reset link is on its way.</p>}

          {forgotMode ? <>
            <button type="button" onClick={handleForgotPassword} disabled={resetLoading || resetSent} className="w-full rounded-md bg-[#142d4e] py-3 font-semibold text-white transition hover:bg-[#23834b] disabled:cursor-not-allowed disabled:opacity-60">{resetLoading ? "Sending link..." : resetSent ? "Reset link sent" : "Send reset link"}</button>
            <button type="button" onClick={() => { setForgotMode(false); setError(""); setResetSent(false); }} className="mt-3 w-full py-2 text-sm font-semibold text-green-700 hover:underline">Back to sign in</button>
          </> : <button type="submit" disabled={loading} className="w-full rounded-md bg-[#142d4e] py-3 font-semibold text-white transition hover:bg-[#23834b] disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Signing in..." : "Sign In"}</button>}

          <p className="mt-6 text-center text-xs text-slate-400">
            Owner access only.
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          © {year ?? "2026"} LONE ENTERPRISES
        </p>
      </div>
    </main>
  );
}
