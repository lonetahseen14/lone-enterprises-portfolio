"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BellRing, CalendarClock, Check, CircleDollarSign, Clock3, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { FinancialRecord, money, readableDate } from "@/lib/owner";

type Inquiry = { id: string; name: string; email: string; phone: string; subject: string; message: string; status: "new" | "read" | "closed"; created_at: string };
type Reminder = { id: string; title: string; due_at: string; is_done: boolean; created_at: string };
type Activity = { id: string; title: string; details: string | null; created_at: string };

export default function OwnerNotificationsPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [payments, setPayments] = useState<FinancialRecord[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const [inquiryResult, reminderResult, paymentResult, activityResult] = await Promise.all([
      supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(40),
      supabase.from("owner_reminders").select("*").order("due_at", { ascending: true }),
      supabase.from("financial_records").select("*").eq("kind", "income").eq("status", "pending").order("due_date", { ascending: true }),
      supabase.from("owner_activities").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    const loadError = inquiryResult.error || reminderResult.error || paymentResult.error || activityResult.error;
    if (loadError) setError(loadError.message);
    else {
      setInquiries((inquiryResult.data ?? []) as Inquiry[]);
      setReminders((reminderResult.data ?? []) as Reminder[]);
      setPayments((paymentResult.data ?? []) as FinancialRecord[]);
      setActivities((activityResult.data ?? []) as Activity[]);
    }
    setLoading(false);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function addReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("owner_reminders").insert({ title: title.trim(), due_at: new Date(dueAt).toISOString() });
    if (insertError) setError(insertError.message);
    else { setTitle(""); setDueAt(""); setNotice("Reminder added."); await load(); }
    setSaving(false);
  }

  async function updateInquiry(inquiry: Inquiry, status: Inquiry["status"]) {
    setBusy(inquiry.id); setError("");
    const { error: updateError } = await supabase.from("inquiries").update({ status }).eq("id", inquiry.id);
    if (updateError) setError(updateError.message);
    else setInquiries((current) => current.map((item) => item.id === inquiry.id ? { ...item, status } : item));
    setBusy("");
  }

  async function updateReminder(reminder: Reminder, is_done: boolean) {
    setBusy(reminder.id); setError("");
    const { error: updateError } = await supabase.from("owner_reminders").update({ is_done }).eq("id", reminder.id);
    if (updateError) setError(updateError.message);
    else setReminders((current) => current.map((item) => item.id === reminder.id ? { ...item, is_done } : item));
    setBusy("");
  }

  async function deleteReminder(reminder: Reminder) {
    const { error: deleteError } = await supabase.from("owner_reminders").delete().eq("id", reminder.id);
    if (deleteError) setError(deleteError.message);
    else setReminders((current) => current.filter((item) => item.id !== reminder.id));
  }

  async function deleteActivity(activity: Activity) {
    if (!window.confirm(`Delete project update “${activity.title}”?`)) return;
    setBusy(activity.id); setError(""); setNotice("");
    const { data: deletedActivity, error: deleteError } = await supabase.from("owner_activities").delete().eq("id", activity.id).select("id").maybeSingle();
    if (deleteError) setError(deleteError.message);
    else if (!deletedActivity) setError("The update was not deleted. Apply supabase/migrations/20261225000000_enable_owner_activity_deletion.sql in Supabase first.");
    else {
      setActivities((current) => current.filter((item) => item.id !== activity.id));
      setNotice("Project update deleted.");
    }
    setBusy("");
  }

  return <>
    <div className="mb-6"><Link href="/owner" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-green-700"><ArrowLeft size={16} />Dashboard</Link><h1 className="text-3xl font-bold text-[#142d4e]">Notifications &amp; reminders</h1><p className="mt-2 text-sm text-slate-500">Website inquiries, pending payments, project updates and your reminders.</p></div>
    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {loading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-green-700" /></div> : <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#142d4e]">New project inquiries</h2><p className="mt-1 text-sm text-slate-500">Messages submitted from the website contact form.</p></div><BellRing className="text-green-700" /></div>
        {inquiries.length === 0 ? <p className="py-8 text-sm text-slate-500">No website inquiries yet.</p> : <div className="mt-4 space-y-3">{inquiries.map((inquiry) => <article key={inquiry.id} className="rounded-lg border border-slate-100 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold text-[#142d4e]">{inquiry.name}<span className="ml-2 text-xs font-medium text-slate-500">{inquiry.subject}</span></p><p className="mt-1 text-xs text-slate-500">{inquiry.email} · {inquiry.phone} · {readableDate(inquiry.created_at)}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${inquiry.status === "new" ? "bg-amber-50 text-amber-800" : inquiry.status === "closed" ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-blue-700"}`}>{inquiry.status}</span></div><p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{inquiry.message}</p><div className="mt-3 flex gap-2">{inquiry.status === "new" && <button onClick={() => updateInquiry(inquiry, "read")} disabled={busy === inquiry.id} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-green-500 hover:text-green-700">Mark read</button>}{inquiry.status !== "closed" && <button onClick={() => updateInquiry(inquiry, "closed")} disabled={busy === inquiry.id} className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-green-500 hover:text-green-700">Close inquiry</button>}</div></article>)}</div>}
      </section>

      <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#142d4e]">Pending payments</h2><p className="mt-1 text-sm text-slate-500">Income records still marked as pending.</p></div><CircleDollarSign className="text-amber-600" /></div>{payments.length === 0 ? <p className="py-6 text-sm text-slate-500">No pending payments.</p> : <ul className="mt-3 divide-y divide-slate-100">{payments.map((payment) => <li key={payment.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold text-[#142d4e]">{payment.title}</p><p className="mt-1 text-xs text-slate-500">{payment.due_date ? `Due ${readableDate(payment.due_date)}` : "No due date"}</p></div><span className="font-bold text-amber-700">{money(Number(payment.amount))}</span></li>)}</ul>}<Link href="/owner/finance" className="mt-3 inline-block text-sm font-semibold text-green-700 hover:underline">Manage finances</Link></section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#142d4e]">Important reminders</h2><p className="mt-1 text-sm text-slate-500">Follow-ups and dates you want to remember.</p></div><CalendarClock className="text-green-700" /></div>
          <form onSubmit={addReminder} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]"><input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Reminder title" className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-600" /><input required type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-600" /><button disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#142d4e] px-3 py-2 text-sm font-semibold text-white hover:bg-green-700"><Plus size={15} />Add</button></form>
          {reminders.length === 0 ? <p className="py-5 text-sm text-slate-500">No reminders added yet.</p> : <ul className="mt-3 divide-y divide-slate-100">{reminders.map((reminder) => <li key={reminder.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className={`truncate text-sm font-semibold ${reminder.is_done ? "text-slate-400 line-through" : "text-[#142d4e]"}`}>{reminder.title}</p><p className="mt-1 text-xs text-slate-500">Due {new Date(reminder.due_at).toLocaleString()}</p></div><div className="flex shrink-0 gap-1"><button onClick={() => updateReminder(reminder, !reminder.is_done)} aria-label={reminder.is_done ? "Reopen reminder" : "Complete reminder"} className={`rounded-lg p-2 ${reminder.is_done ? "text-slate-400" : "text-green-700 hover:bg-green-50"}`}><Check size={16} /></button><button onClick={() => deleteReminder(reminder)} aria-label={`Delete ${reminder.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 size={15} /></button></div></li>)}</ul>}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#142d4e]">Project updates</h2><p className="mt-1 text-sm text-slate-500">Recent project changes.</p></div><Clock3 className="text-blue-700" /></div>{activities.length === 0 ? <p className="py-6 text-sm text-slate-500">Project updates will appear here.</p> : <ul className="mt-3 divide-y divide-slate-100">{activities.map((activity) => <li key={activity.id} className="flex items-start justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-semibold text-[#142d4e]">{activity.title}</p><p className="mt-1 text-sm text-slate-500">{activity.details}</p><p className="mt-1 text-xs text-slate-400">{readableDate(activity.created_at)}</p></div><button onClick={() => deleteActivity(activity)} disabled={busy === activity.id} aria-label={`Delete project update: ${activity.title}`} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-60">{busy === activity.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button></li>)}</ul>}</section>
      </div>
    </div>}
  </>;
}
