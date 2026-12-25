"use client";

import { FormEvent, useEffect, useState } from "react";
import { BellRing, CalendarClock, Check, CircleAlert, CircleDollarSign, Clock3, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { AlertPreferences, DEFAULT_ALERT_PREFERENCES, readAlertPreferences } from "@/lib/preferences";

type Inquiry = { id: string; name: string; email: string; phone: string; subject: string; message: string; status: "new" | "read" | "closed"; created_at: string };
type Reminder = { id: string; title: string; due_at: string; is_done: boolean; created_at: string };
type Payment = { id: string; title: string; amount: number; due_date: string | null; client_id: string | null };
type Activity = { id: string; title: string; details: string | null; created_at: string };
const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);
const date = (value: string) => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function NotificationsPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [preferences, setPreferences] = useState<AlertPreferences>(DEFAULT_ALERT_PREFERENCES);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const [inquiryResult, reminderResult, paymentResult, activityResult] = await Promise.all([
      supabase.from("inquiries").select("id,name,email,phone,subject,message,status,created_at").order("created_at", { ascending: false }).limit(40),
      supabase.from("owner_reminders").select("*").order("due_at", { ascending: true }),
      supabase.from("financial_records").select("id,title,amount,due_date,client_id").eq("kind", "income").eq("status", "pending").order("due_date", { ascending: true }),
      supabase.from("owner_activities").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    const failure = inquiryResult.error || reminderResult.error || paymentResult.error || activityResult.error;
    if (failure) setError(failure.message);
    else { setInquiries((inquiryResult.data ?? []) as Inquiry[]); setReminders((reminderResult.data ?? []) as Reminder[]); setPayments((paymentResult.data ?? []) as Payment[]); setActivities((activityResult.data ?? []) as Activity[]); setError(""); }
    setLoading(false);
  }
  useEffect(() => {
    setPreferences(readAlertPreferences());
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function addReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("owner_reminders").insert({ title: title.trim(), due_at: new Date(dueAt).toISOString() });
    if (insertError) setError(insertError.message);
    else { setTitle(""); setDueAt(""); setNotice("Reminder added."); await load(); }
    setSaving(false);
  }

  async function setInquiryStatus(inquiry: Inquiry, status: Inquiry["status"]) {
    setBusyId(inquiry.id); setError("");
    const { error: updateError } = await supabase.from("inquiries").update({ status }).eq("id", inquiry.id);
    if (updateError) setError(updateError.message);
    else setInquiries((current) => current.map((item) => item.id === inquiry.id ? { ...item, status } : item));
    setBusyId("");
  }

  async function setReminderDone(reminder: Reminder, is_done: boolean) {
    setBusyId(reminder.id); setError("");
    const { error: updateError } = await supabase.from("owner_reminders").update({ is_done }).eq("id", reminder.id);
    if (updateError) setError(updateError.message);
    else setReminders((current) => current.map((item) => item.id === reminder.id ? { ...item, is_done } : item));
    setBusyId("");
  }

  async function deleteReminder(reminder: Reminder) {
    if (!window.confirm(`Delete reminder “${reminder.title}”?`)) return;
    setBusyId(reminder.id); setError("");
    const { error: deleteError } = await supabase.from("owner_reminders").delete().eq("id", reminder.id);
    if (deleteError) setError(deleteError.message);
    else setReminders((current) => current.filter((item) => item.id !== reminder.id));
    setBusyId("");
  }

  const panel = "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6";
  return <>
    <div className="relative mb-7 overflow-hidden rounded-2xl bg-[#102744] p-6 text-white shadow-lg sm:p-8"><div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" /><div className="relative flex items-center justify-between gap-5"><div><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-green-200"><span className="h-2 w-2 rounded-full bg-[#00d084]" /> BUSINESS UPDATES</p><h1 className="text-2xl font-extrabold sm:text-3xl">Notifications <span className="text-[#00d084]">& Reminders</span></h1><p className="mt-2 text-sm text-white/65">Website inquiries, payment follow-ups and recent activity.</p></div><div className="hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 sm:flex"><BellRing className="text-[#00d084]" size={28} /></div></div></div>
    {error && <div role="alert" className="mb-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><CircleAlert size={18} />{error}</div>}{notice && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
    {loading ? <div className="flex justify-center rounded-2xl bg-white py-20"><Loader2 className="animate-spin text-[#23834b]" /></div> : <div className="grid gap-5 xl:grid-cols-2">
      {preferences.enabled && preferences.inquiries && <section className={panel}><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-wider text-[#23834b]">WEBSITE MESSAGES</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">Project inquiries</h2><p className="mt-1 text-sm text-gray-500">Messages submitted through the contact form.</p></div><BellRing className="text-[#23834b]" /></div>
        {inquiries.length === 0 ? <p className="py-8 text-sm text-gray-400">No website inquiries yet.</p> : <div className="mt-4 space-y-3">{inquiries.map((inquiry) => <article key={inquiry.id} className="rounded-xl border border-gray-100 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold text-[#142d4e]">{inquiry.name}<span className="ml-2 text-xs font-medium text-gray-500">{inquiry.subject}</span></p><p className="mt-1 text-xs text-gray-500">{inquiry.email} · {inquiry.phone} · {date(inquiry.created_at)}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${inquiry.status === "new" ? "bg-amber-50 text-amber-700" : inquiry.status === "closed" ? "bg-gray-100 text-gray-500" : "bg-blue-50 text-blue-700"}`}>{inquiry.status}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-5 text-gray-600">{inquiry.message}</p><div className="mt-3 flex flex-wrap gap-2">{inquiry.status === "new" && <button onClick={() => void setInquiryStatus(inquiry, "read")} disabled={busyId === inquiry.id} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-[#23834b] hover:text-[#23834b]">Mark read</button>}{inquiry.status !== "closed" && <button onClick={() => void setInquiryStatus(inquiry, "closed")} disabled={busyId === inquiry.id} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-[#23834b] hover:text-[#23834b]">Close inquiry</button>}</div></article>)}</div>}
      </section>}
      <div className="space-y-5">
        {preferences.enabled && preferences.payments && <section className={panel}><div className="flex items-center justify-between"><div><p className="text-xs font-bold tracking-wider text-[#23834b]">FOLLOW UP</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">Pending payments</h2><p className="mt-1 text-sm text-gray-500">Income records still marked pending.</p></div><CircleDollarSign className="text-amber-600" /></div>{payments.length === 0 ? <p className="py-6 text-sm text-gray-400">No pending payments.</p> : <ul className="mt-3 divide-y divide-gray-100">{payments.map((payment) => <li key={payment.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold text-[#142d4e]">{payment.title}</p><p className="mt-1 text-xs text-gray-500">{payment.due_date ? `Due ${new Date(`${payment.due_date}T00:00:00`).toLocaleDateString("en-IN")}` : "No due date"}</p></div><span className="font-bold text-amber-700">{money(Number(payment.amount))}</span></li>)}</ul>}</section>}
        {preferences.enabled && preferences.reminders && <section className={panel}><div className="flex items-center justify-between"><div><p className="text-xs font-bold tracking-wider text-[#23834b]">PLAN AHEAD</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">Important reminders</h2><p className="mt-1 text-sm text-gray-500">Follow-ups and dates to remember.</p></div><CalendarClock className="text-[#23834b]" /></div>
          <form onSubmit={addReminder} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]"><input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Reminder title" className="min-w-0 rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#23834b]" /><input required type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} className="min-w-0 rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#23834b]" /><button disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#142d4e] px-3 py-2 text-sm font-semibold text-white hover:bg-[#1d4772]"><Plus size={15} />Add</button></form>
          {reminders.length === 0 ? <p className="py-5 text-sm text-gray-400">No reminders added yet.</p> : <ul className="mt-3 divide-y divide-gray-100">{reminders.map((reminder) => <li key={reminder.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className={`truncate text-sm font-semibold ${reminder.is_done ? "text-gray-400 line-through" : "text-[#142d4e]"}`}>{reminder.title}</p><p className="mt-1 text-xs text-gray-500">Due {date(reminder.due_at)}</p></div><div className="flex shrink-0 gap-1"><button onClick={() => void setReminderDone(reminder, !reminder.is_done)} disabled={busyId === reminder.id} aria-label={reminder.is_done ? "Reopen reminder" : "Complete reminder"} className={`rounded-lg p-2 ${reminder.is_done ? "text-gray-400" : "text-[#23834b] hover:bg-[#eaf5f0]"}`}><Check size={16} /></button><button onClick={() => void deleteReminder(reminder)} disabled={busyId === reminder.id} aria-label={`Delete ${reminder.title}`} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600">{busyId === reminder.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}</button></div></li>)}</ul>}
        </section>}
        {preferences.enabled && preferences.projectUpdates && <section className={panel}><div className="flex items-center justify-between"><div><p className="text-xs font-bold tracking-wider text-[#23834b]">LATEST UPDATES</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">Recent activity</h2><p className="mt-1 text-sm text-gray-500">Latest project and business changes.</p></div><Clock3 className="text-[#1d4772]" /></div>{activities.length === 0 ? <p className="py-6 text-sm text-gray-400">New project updates will appear here.</p> : <ul className="mt-3 divide-y divide-gray-100">{activities.map((activity) => <li key={activity.id} className="py-3"><p className="text-sm font-semibold text-[#142d4e]">{activity.title}</p>{activity.details && <p className="mt-1 text-sm text-gray-500">{activity.details}</p>}<p className="mt-1 text-xs text-gray-400">{date(activity.created_at)}</p></li>)}</ul>}</section>}
      </div>
      {(!preferences.enabled || (!preferences.inquiries && !preferences.projectUpdates && !preferences.payments && !preferences.reminders)) && <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-sm text-gray-500">Dashboard notifications are turned off. You can change them in Settings.</div>}
    </div>}
  </>;
}
