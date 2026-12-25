"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CircleAlert, CircleDollarSign, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Kind = "income" | "expense";
type PaymentStatus = "pending" | "paid";
type RecordRow = { id: string; kind: Kind; title: string; amount: number; status: PaymentStatus; category: string | null; project_id: string | null; client_id: string | null; due_date: string | null; notes: string | null; created_at: string };
type Option = { id: string; title?: string; name?: string };
type Draft = { kind: Kind; title: string; amount: string; status: PaymentStatus; category: string; project_id: string; due_date: string; notes: string };
const blank: Draft = { kind: "income", title: "", amount: "", status: "pending", category: "", project_id: "", due_date: "", notes: "" };
const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);

export default function FinancePage() {
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [projects, setProjects] = useState<Option[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const [recordResult, projectResult] = await Promise.all([
      supabase.from("financial_records").select("*").order("created_at", { ascending: false }),
      supabase.from("projects").select("id,title").order("title"),
    ]);
    const failure = recordResult.error || projectResult.error;
    if (failure) setError(failure.message);
    else { setRecords((recordResult.data ?? []) as RecordRow[]); setProjects(projectResult.data ?? []); setError(""); }
    setLoading(false);
  }
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, []);

  function startEdit(record: RecordRow) {
    setEditingId(record.id);
    setDraft({ kind: record.kind, title: record.title, amount: String(record.amount), status: record.status, category: record.category ?? "", project_id: record.project_id ?? "", due_date: record.due_date ?? "", notes: record.notes ?? "" });
    document.getElementById("finance-form")?.scrollIntoView({ behavior: "smooth" });
  }
  function clearForm() { setDraft(blank); setEditingId(null); }

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const values = { ...draft, title: draft.title.trim(), amount: Number(draft.amount), category: draft.category.trim() || null, project_id: draft.project_id || null, client_id: editingId ? records.find((record) => record.id === editingId)?.client_id ?? null : null, due_date: draft.due_date || null, notes: draft.notes.trim() || null, updated_at: new Date().toISOString() };
    const result = editingId
      ? await supabase.from("financial_records").update(values).eq("id", editingId)
      : await supabase.from("financial_records").insert(values);
    if (result.error) setError(result.error.message);
    else { setNotice(editingId ? "Financial record updated." : "Financial record added."); clearForm(); await load(); }
    setSaving(false);
  }

  async function togglePaid(record: RecordRow) {
    setBusyId(record.id); setError("");
    const status: PaymentStatus = record.status === "paid" ? "pending" : "paid";
    const { error: updateError } = await supabase.from("financial_records").update({ status, updated_at: new Date().toISOString() }).eq("id", record.id);
    if (updateError) setError(updateError.message);
    else { setRecords((current) => current.map((item) => item.id === record.id ? { ...item, status } : item)); setNotice(status === "paid" ? "Record marked paid." : "Record marked pending."); }
    setBusyId("");
  }

  async function deleteRecord(record: RecordRow) {
    if (!window.confirm(`Delete financial record “${record.title}”?`)) return;
    setBusyId(record.id); setError("");
    const { error: deleteError } = await supabase.from("financial_records").delete().eq("id", record.id);
    if (deleteError) setError(deleteError.message);
    else { setRecords((current) => current.filter((item) => item.id !== record.id)); setNotice("Financial record deleted."); if (editingId === record.id) clearForm(); }
    setBusyId("");
  }

  const received = records.filter((record) => record.kind === "income" && record.status === "paid").reduce((sum, record) => sum + Number(record.amount), 0);
  const pending = records.filter((record) => record.kind === "income" && record.status === "pending").reduce((sum, record) => sum + Number(record.amount), 0);
  const expenses = records.filter((record) => record.kind === "expense").reduce((sum, record) => sum + Number(record.amount), 0);
  const projectNames = Object.fromEntries(projects.map((item) => [item.id, item.title ?? "Project"]));
  const fieldClass = "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#182433] outline-none transition focus:border-[#23834b] focus:ring-4 focus:ring-[#23834b]/10";

  return <>
    <div className="relative mb-7 overflow-hidden rounded-2xl bg-[#102744] p-6 text-white shadow-lg sm:p-8"><div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" /><div className="relative flex items-center justify-between gap-5"><div><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-green-200"><span className="h-2 w-2 rounded-full bg-[#00d084]" /> BUSINESS FINANCE</p><h1 className="text-2xl font-extrabold sm:text-3xl">Finance <span className="text-[#00d084]">Management</span></h1><p className="mt-2 text-sm text-white/65">Track income, pending payments and business expenses.</p></div><div className="hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 sm:flex"><CircleDollarSign className="text-[#00d084]" size={28} /></div></div></div>
    <div className="mb-6 grid gap-4 sm:grid-cols-3">{[["Revenue received", received, "text-[#23834b] bg-[#eaf5f0]"], ["Pending payments", pending, "text-amber-700 bg-amber-50"], ["Recorded expenses", expenses, "text-red-600 bg-red-50"]].map(([label, amount, style]) => <div key={String(label)} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><span className={`inline-flex rounded-xl p-2 ${style}`}><CircleDollarSign size={18} /></span><p className="mt-3 text-sm text-gray-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-[#142d4e]">{money(Number(amount))}</p></div>)}</div>
    {error && <div role="alert" className="mb-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><CircleAlert size={18} />{error}</div>}{notice && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
    <form id="finance-form" onSubmit={saveRecord} className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="text-xs font-bold tracking-wider text-[#23834b]">{editingId ? "UPDATE ENTRY" : "NEW ENTRY"}</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">{editingId ? "Edit financial record" : "Add a transaction"}</h2><p className="mt-1 text-xs text-gray-400">Amounts are recorded in Indian rupees (INR).</p></div>{editingId && <button type="button" onClick={clearForm} aria-label="Cancel editing" className="rounded-lg border border-gray-200 p-2 text-gray-500"><X size={18} /></button>}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="text-xs font-semibold text-gray-600">Type<select required value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as Kind })} className={fieldClass}><option value="income">Income</option><option value="expense">Expense</option></select></label>
        <label className="text-xs font-semibold text-gray-600">Title *<input required maxLength={160} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={fieldClass} placeholder="Payment or expense name" /></label>
        <label className="text-xs font-semibold text-gray-600">Amount (₹) *<input required type="number" min="0.01" step="0.01" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} className={fieldClass} placeholder="0.00" /></label>
        <label className="text-xs font-semibold text-gray-600">Payment status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as PaymentStatus })} className={fieldClass}><option value="pending">Pending</option><option value="paid">Paid</option></select></label>
        <label className="text-xs font-semibold text-gray-600">Category<input maxLength={100} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className={fieldClass} placeholder="e.g. Materials" /></label>
        <label className="text-xs font-semibold text-gray-600">Due date<input type="date" value={draft.due_date} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-gray-600">Project<select value={draft.project_id} onChange={(event) => setDraft({ ...draft, project_id: event.target.value })} className={fieldClass}><option value="">No project linked</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label className="text-xs font-semibold text-gray-600 sm:col-span-2 xl:col-span-1">Notes<input maxLength={1000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} className={fieldClass} placeholder="Optional details" /></label>
      </div><div className="mt-4 flex gap-3"><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1d4772] disabled:opacity-60">{saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Save size={17} /> : <Plus size={17} />}{editingId ? "Save changes" : "Add record"}</button>{editingId && <button type="button" onClick={clearForm} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600">Cancel</button>}</div>
    </form>
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b border-gray-100 p-5 sm:px-6"><p className="text-xs font-bold tracking-wider text-[#23834b]">BUSINESS RECORDS</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">Transactions <span className="font-normal text-gray-400">({records.length})</span></h2><p className="mt-1 text-sm text-gray-500">Recorded balance: <strong className={received - expenses >= 0 ? "text-[#23834b]" : "text-red-600"}>{money(received - expenses)}</strong></p></div>
      {loading ? <div className="flex justify-center py-14"><Loader2 className="animate-spin text-[#23834b]" /></div> : records.length === 0 ? <p className="p-10 text-center text-sm text-gray-500">No financial records yet.</p> : <div className="divide-y divide-gray-100">{records.map((record) => <article key={record.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-full ${record.kind === "income" ? "bg-[#eaf5f0] text-[#23834b]" : "bg-red-50 text-red-600"}`}>{record.kind === "income" ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</span><div className="min-w-0"><p className="truncate font-semibold text-[#142d4e]">{record.title}</p><p className="mt-1 truncate text-xs text-gray-500">{record.category || (record.kind === "income" ? "Payment" : "Expense")} · {record.project_id ? projectNames[record.project_id] || "Project" : "No project"}{record.due_date ? ` · Due ${new Date(`${record.due_date}T00:00:00`).toLocaleDateString("en-IN")}` : ""}</p></div></div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3"><div className="min-w-24 text-right"><p className={`font-bold ${record.kind === "income" ? "text-[#23834b]" : "text-[#142d4e]"}`}>{record.kind === "expense" ? "−" : "+"}{money(Number(record.amount))}</p><span className={`text-xs font-semibold ${record.status === "paid" ? "text-[#23834b]" : "text-amber-700"}`}>{record.status === "paid" ? "Paid" : "Pending"}</span></div><button onClick={() => void togglePaid(record)} disabled={busyId === record.id} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:border-[#23834b] hover:text-[#23834b]">{record.status === "paid" ? "Mark pending" : "Mark paid"}</button><button onClick={() => startEdit(record)} aria-label={`Edit ${record.title}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><Pencil size={16} /></button><button onClick={() => void deleteRecord(record)} disabled={busyId === record.id} aria-label={`Delete ${record.title}`} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600">{busyId === record.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button></div>
      </article>)}</div>}</section>
  </>;
}
