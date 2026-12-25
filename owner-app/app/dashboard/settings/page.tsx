"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Download, Eye, EyeOff, KeyRound, Loader2, LogOut, Mail, RotateCcw, Save, ShieldCheck, UserRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { AlertPreferences, DEFAULT_ALERT_PREFERENCES, DashboardPagePath, readAlertPreferences, saveAlertPreferences } from "@/lib/preferences";

export default function SettingsPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [preferences, setPreferences] = useState<AlertPreferences>(DEFAULT_ALERT_PREFERENCES);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setPreferences(readAlertPreferences());
    async function loadAccount() {
      const { data, error: userError } = await supabase.auth.getUser();
      if (!active) return;
      if (userError) setError(userError.message);
      else {
        setEmail(data.user?.email ?? "");
        setDisplayName(String(data.user?.user_metadata?.full_name ?? ""));
      }
      setLoading(false);
    }
    void loadAccount();
    return () => { active = false; };
  }, []);

  function updatePreferences<Key extends keyof AlertPreferences>(key: Key, value: AlertPreferences[Key]) {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    try {
      saveAlertPreferences(next);
      setNotice("Notification preferences saved on this device.");
      setError("");
    } catch {
      setError("These settings could not be saved in this browser.");
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); setSavingProfile(true);
    const { error: updateError } = await supabase.auth.updateUser({ data: { full_name: displayName.trim() } });
    if (updateError) setError(updateError.message);
    else setNotice("Owner profile updated.");
    setSavingProfile(false);
  }

  async function requestEmailChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    if (newEmail.trim().toLowerCase() === email.toLowerCase()) { setError("Enter an email address different from the current one."); return; }
    setSavingEmail(true);
    const { error: updateError } = await supabase.auth.updateUser({ email: newEmail.trim() });
    if (updateError) setError(updateError.message);
    else { setNotice("Email change requested. Follow the verification link sent by Supabase before the new address becomes active."); setNewEmail(""); }
    setSavingEmail(false);
  }

  function resetPreferences() {
    setPreferences(DEFAULT_ALERT_PREFERENCES);
    try {
      saveAlertPreferences(DEFAULT_ALERT_PREFERENCES);
      setNotice("Dashboard preferences restored to defaults.");
      setError("");
    } catch {
      setError("Preferences could not be reset in this browser.");
    }
  }

  async function exportBusinessData() {
    setExporting(true); setError(""); setNotice("");
    const tables = ["projects", "clients", "financial_records", "inquiries", "owner_reminders", "owner_activities"] as const;
    const results = await Promise.all(tables.map(async (table) => {
      const { data, error: exportError } = await supabase.from(table).select("*");
      return { table, data, error: exportError };
    }));
    const failure = results.find((result) => result.error)?.error;
    if (failure) {
      setError(`Backup could not be created: ${failure.message}`);
      setExporting(false);
      return;
    }
    const backup = Object.fromEntries(results.map(({ table, data }) => [table, data ?? []]));
    const file = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...backup }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lone-enterprises-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Business data backup downloaded.");
    setExporting(false);
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    if (password !== confirmPassword) { setError("The passwords do not match."); return; }
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError(updateError.message);
    else { setPassword(""); setConfirmPassword(""); setNotice("Your password has been updated."); }
    setSaving(false);
  }

  async function signOutEverywhere() {
    if (!window.confirm("Sign out this account on all devices? You will need to sign in again here.")) return;
    setSigningOut(true);
    setError("");
    const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
    if (signOutError) {
      setError(signOutError.message);
      setSigningOut(false);
    } else {
      router.replace("/");
    }
  }

  const inputClass = "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#182433] outline-none transition placeholder:text-gray-400 focus:border-[#23834b] focus:ring-4 focus:ring-[#23834b]/10";
  return <>
    <div className="relative mb-7 overflow-hidden rounded-2xl bg-[#102744] p-6 text-white shadow-lg sm:p-8"><div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" /><div className="relative flex items-center justify-between gap-5"><div><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-green-200"><span className="h-2 w-2 rounded-full bg-[#00d084]" /> ACCOUNT PREFERENCES</p><h1 className="text-2xl font-extrabold sm:text-3xl">Owner <span className="text-[#00d084]">Settings</span></h1><p className="mt-2 text-sm text-white/65">Account details and sign-in security.</p></div><div className="hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 sm:flex"><ShieldCheck className="text-[#00d084]" size={28} /></div></div></div>
    <div className="mb-5"><p className="text-xs font-bold tracking-[0.18em] text-[#23834b]">OWNER ACCOUNT</p><h2 className="mt-2 text-2xl font-extrabold text-[#142d4e]">Account & security</h2><p className="mt-2 text-sm text-gray-500">Manage the account used to access this private dashboard.</p></div>
    {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]"><UserRound size={21} /></span><div><h3 className="font-bold text-[#142d4e]">Owner account</h3><p className="mt-1 text-xs text-gray-400">Signed-in account details</p></div></div><div className="mt-6"><label className="text-xs font-semibold text-gray-600">Account email</label><div className="mt-2 rounded-xl border border-gray-200 bg-[#f3f6f9] px-4 py-3 text-sm text-[#142d4e]">{loading ? "Loading account..." : email || "Email unavailable"}</div><p className="mt-2 text-xs leading-5 text-gray-400">This owner account is used to verify dashboard access.</p></div><div className="mt-5 flex items-start gap-3 rounded-xl bg-[#f3f6f9] p-4"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#23834b]" /><p className="text-xs leading-5 text-gray-500">Only the authorized owner account can manage these settings and business records.</p></div></section>
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]"><KeyRound size={21} /></span><div><h3 className="font-bold text-[#142d4e]">Change password</h3><p className="mt-1 text-xs text-gray-400">Choose a new sign-in password</p></div></div><form onSubmit={changePassword} className="mt-6 space-y-4"><label className="block text-xs font-semibold text-gray-600">New password<div className="relative"><input required minLength={8} autoComplete="new-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} className={`${inputClass} pr-12`} placeholder="At least 8 characters" /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#142d4e]">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label><label className="block text-xs font-semibold text-gray-600">Confirm new password<input required minLength={8} autoComplete="new-password" type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} placeholder="Enter the new password again" /></label><button disabled={saving || loading || !email} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4772] disabled:cursor-not-allowed disabled:opacity-60">{saving ? <Loader2 size={17} className="animate-spin" /> : <KeyRound size={16} />}{saving ? "Updating..." : "Update password"}</button></form></section>
    </div>
    <section className="mt-5 grid gap-5 xl:grid-cols-2">
      <form onSubmit={saveProfile} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]"><UserRound size={21} /></span><div><h3 className="font-bold text-[#142d4e]">Owner profile</h3><p className="mt-1 text-xs text-gray-400">Set the name shown for your owner account.</p></div></div><label className="mt-5 block text-xs font-semibold text-gray-600">Display name<input maxLength={100} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className={inputClass} placeholder="Owner name" /></label><button disabled={savingProfile || loading} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#142d4e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1d4772] disabled:opacity-60">{savingProfile ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Save profile</button></form>
      <form onSubmit={requestEmailChange} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]"><Mail size={21} /></span><div><h3 className="font-bold text-[#142d4e]">Change account email</h3><p className="mt-1 text-xs text-gray-400">A verification link is required to activate it.</p></div></div><p className="mt-5 text-xs text-gray-500">Current email: <span className="font-semibold text-[#142d4e]">{email || "Loading..."}</span></p><label className="mt-3 block text-xs font-semibold text-gray-600">New email address<input required type="email" autoComplete="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} className={inputClass} placeholder="name@example.com" /></label><button disabled={savingEmail || loading} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#142d4e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1d4772] disabled:opacity-60">{savingEmail ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}Request email change</button></form>
    </section>
    <section className="mt-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h3 className="font-bold text-[#142d4e]">Default page after sign-in</h3><p className="mt-1 text-xs text-gray-500">Choose where the app opens after your next sign-in.</p></div><select value={preferences.defaultPage} onChange={(event) => updatePreferences("defaultPage", event.target.value as DashboardPagePath)} className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#142d4e] outline-none focus:border-[#23834b]"><option value="/dashboard">Overview</option><option value="/dashboard/projects">Projects</option><option value="/dashboard/partners">Partners</option><option value="/dashboard/finance">Finance</option><option value="/dashboard/notifications">Notifications</option></select></div></section>
    <section className="mt-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]"><Bell size={21} /></span><div><h3 className="font-bold text-[#142d4e]">Notification preferences</h3><p className="mt-1 text-xs text-gray-400">Choose which updates appear on the Notifications page.</p></div></div>
      <div className="mt-5 divide-y divide-gray-100 rounded-xl border border-gray-100 px-4">
        <ToggleRow title="Dashboard notifications" description="Master switch for all notification categories." checked={preferences.enabled} onChange={(value) => updatePreferences("enabled", value)} />
        <ToggleRow title="Website inquiries" description="New messages submitted through the contact form." checked={preferences.inquiries} disabled={!preferences.enabled} onChange={(value) => updatePreferences("inquiries", value)} />
        <ToggleRow title="Project updates" description="Recent project and business activity." checked={preferences.projectUpdates} disabled={!preferences.enabled} onChange={(value) => updatePreferences("projectUpdates", value)} />
        <ToggleRow title="Pending payments" description="Income records that still need follow-up." checked={preferences.payments} disabled={!preferences.enabled} onChange={(value) => updatePreferences("payments", value)} />
        <ToggleRow title="Reminders" description="Tasks and dates you have added." checked={preferences.reminders} disabled={!preferences.enabled} onChange={(value) => updatePreferences("reminders", value)} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-xs leading-5 text-gray-400">These switches control dashboard visibility. Email and phone push alerts are not configured.</p><button type="button" onClick={resetPreferences} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:border-[#23834b] hover:text-[#23834b]"><RotateCcw size={14} />Reset preferences</button></div>
    </section>
    <section className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6"><div><h3 className="font-bold text-[#142d4e]">Business data backup</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-gray-500">Download projects, clients, finance records, inquiries, reminders and activity as a JSON file.</p></div><button type="button" onClick={() => void exportBusinessData()} disabled={exporting} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-[#142d4e] transition hover:border-[#23834b] hover:text-[#23834b] disabled:opacity-60">{exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}{exporting ? "Preparing backup..." : "Download backup"}</button></section>
    <section className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-red-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6"><div><h3 className="font-bold text-[#142d4e]">Sign out on all devices</h3><p className="mt-1 text-xs leading-5 text-gray-500">End all active sessions for this owner account, including this one.</p></div><button type="button" onClick={() => void signOutEverywhere()} disabled={signingOut} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60">{signingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}{signingOut ? "Signing out..." : "Sign out everywhere"}</button></section>
  </>;
}

function ToggleRow({ title, description, checked, disabled = false, onChange }: { title: string; description: string; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void }) {
  return <div className={`flex items-center justify-between gap-4 py-4 ${disabled ? "opacity-50" : ""}`}><div><p className="text-sm font-semibold text-[#142d4e]">{title}</p><p className="mt-1 text-xs text-gray-500">{description}</p></div><button type="button" role="switch" aria-checked={checked} aria-label={title} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked && !disabled ? "bg-[#00c982]" : "bg-gray-300"}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${checked && !disabled ? "left-6" : "left-1"}`} /></button></div>;
}
