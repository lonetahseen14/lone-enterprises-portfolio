"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const ownerUid = process.env.NEXT_PUBLIC_ADMIN_UID;
      if (session?.user.id === ownerUid && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) setReady(true);
      else if (session && session.user.id !== ownerUid) setError("This account is not authorized to reset the owner password.");
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      const ownerUid = process.env.NEXT_PUBLIC_ADMIN_UID;
      if (session?.user.id === ownerUid) setReady(true);
      else if (session) setError("This account is not authorized to reset the owner password.");
    });

    return () => subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password.length < 8) { setError("Use a password with at least 8 characters."); return; }
    if (password !== confirmPassword) { setError("The passwords do not match."); return; }
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError(updateError.message);
    else { setSuccess(true); setPassword(""); setConfirmPassword(""); }
    setSaving(false);
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#f3f6f9] px-4 py-10"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-700"><ShieldCheck size={26} /></span>
    <h1 className="mt-4 text-center text-2xl font-bold text-[#142d4e]">Set a new password</h1>
    <p className="mt-2 text-center text-sm text-slate-500">Update the password for your owner account.</p>
    {!ready ? <p className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">Open this page using the reset link sent to your email. If the link expired, request another from the login page.</p> : success ? <div className="mt-6"><p role="status" className="rounded-lg bg-green-50 p-4 text-sm text-green-800">Password updated. You can now sign in with the new password.</p><Link href="/admin/login" className="mt-5 block rounded-lg bg-[#142d4e] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-green-700">Return to login</Link></div> : <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold text-slate-700">New password<span className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-300 px-3"><LockKeyhole size={17} className="text-slate-400" /><input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full py-3 text-sm outline-none" /></span></label>
      <label className="block text-sm font-semibold text-slate-700">Confirm password<span className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-300 px-3"><LockKeyhole size={17} className="text-slate-400" /><input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full py-3 text-sm outline-none" /></span></label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={saving} className="w-full rounded-lg bg-[#142d4e] py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">{saving ? "Saving password…" : "Update password"}</button>
    </form>}
    <Link href="/admin/login" className="mt-5 block text-center text-sm font-semibold text-green-700 hover:underline">Back to owner login</Link>
  </section></main>;
}
