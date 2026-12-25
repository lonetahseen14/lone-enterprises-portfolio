"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, CircleDollarSign, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { FinancialRecord, OwnerClient, OwnerProject, money, readableDate } from "@/lib/owner";

type FinanceForm = { kind: "income" | "expense"; title: string; amount: string; status: "pending" | "paid"; category: string; project_id: string; client_id: string; due_date: string; notes: string };
const emptyForm: FinanceForm = { kind: "income", title: "", amount: "", status: "pending", category: "", project_id: "", client_id: "", due_date: "", notes: "" };

export default function OwnerFinancePage() {
  const [records, setRecords] = useState<FinancialRecord[]>([]);
  const [projects, setProjects] = useState<Pick<OwnerProject, "id" | "title">[]>([]);
  const [clients, setClients] = useState<Pick<OwnerClient, "id" | "name">[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const [recordsResult, projectsResult, clientsResult] = await Promise.all([
      supabase.from("financial_records").select("*").order("created_at", { ascending: false }),
      supabase.from("projects").select("id,title").order("title"),
      supabase.from("clients").select("id,name").order("name"),
    ]);
    const loadError = recordsResult.error || projectsResult.error || clientsResult.error;
    if (loadError) setError(loadError.message);
    else { setRecords((recordsResult.data ?? []) as FinancialRecord[]); setProjects(projectsResult.data ?? []); setClients(clientsResult.data ?? []); }
    setLoading(false);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function addRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const payload = { ...form, title: form.title.trim(), amount: Number(form.amount), category: form.category.trim() || null, project_id: form.project_id || null, client_id: form.client_id || null, due_date: form.due_date || null, notes: form.notes.trim() || null };
    const { error: insertError } = await supabase.from("financial_records").insert(payload);
    if (insertError) setError(insertError.message);
    else { setForm(emptyForm); setNotice("Financial record added."); await load(); }
    setSaving(false);
  }

  async function setPaid(record: FinancialRecord) {
    setBusyId(record.id); setError("");
    const { error: updateError } = await supabase.from("financial_records").update({ status: record.status === "paid" ? "pending" : "paid", updated_at: new Date().toISOString() }).eq("id", record.id);
    if (updateError) setError(updateError.message);
    else setRecords((current) => current.map((item) => item.id === record.id ? { ...item, status: record.status === "paid" ? "pending" : "paid" } : item));
    setBusyId("");
  }

  async function deleteRecord(record: FinancialRecord) {
    if (!window.confirm(`Delete financial record "${record.title}"?`)) return;
    setBusyId(record.id);
    const { error: deleteError } = await supabase.from("financial_records").delete().eq("id", record.id);
    if (deleteError) setError(deleteError.message);
    else setRecords((current) => current.filter((item) => item.id !== record.id));
    setBusyId("");
  }

  const received = records.filter((record) => record.kind === "income" && record.status === "paid").reduce((sum, record) => sum + Number(record.amount), 0);
  const pending = records.filter((record) => record.kind === "income" && record.status === "pending").reduce((sum, record) => sum + Number(record.amount), 0);
  const expenses = records.filter((record) => record.kind === "expense").reduce((sum, record) => sum + Number(record.amount), 0);
  const projectNames = Object.fromEntries(projects.map((project) => [project.id, project.title]));
  const clientNames = Object.fromEntries(clients.map((client) => [client.id, client.name]));

  return <>
    <div className="mb-6"><Link href="/owner" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-green-700"><ArrowLeft size={16} />Dashboard</Link><h1 className="text-3xl font-bold text-[#142d4e]">Financial management</h1><p className="mt-2 text-sm text-slate-500">Track incoming payments, project costs and material expenses.</p></div>
    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    <div className="mb-5 grid gap-4 sm:grid-cols-3"><Summary label="Total revenue received" amount={received} tint="text-green-700 bg-green-50" icon={<ArrowDownLeft size={18} />} /><Summary label="Pending payments" amount={pending} tint="text-amber-700 bg-amber-50" icon={<CircleDollarSign size={18} />} /><Summary label="Recorded expenses" amount={expenses} tint="text-red-700 bg-red-50" icon={<ArrowUpRight size={18} />} /></div>

    <form onSubmit={addRecord} className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-[#142d4e]">Add a financial record</h2>
      <p className="mt-1 text-sm text-slate-500">Use the same record list for client payments and business expenses.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SelectField label="Record type" value={form.kind} onChange={(value) => setForm({ ...form, kind: value as FinanceForm["kind"], status: value === "expense" ? "paid" : form.status })}><option value="income">Client payment</option><option value="expense">Business expense</option></SelectField>
        <InputField label="Title *" value={form.title} required onChange={(value) => setForm({ ...form, title: value })} placeholder="e.g. Pipe material payment" />
        <InputField label="Amount (₹) *" value={form.amount} required type="number" min="0.01" step="0.01" onChange={(value) => setForm({ ...form, amount: value })} />
        <SelectField label="Payment status" value={form.status} onChange={(value) => setForm({ ...form, status: value as FinanceForm["status"] })}><option value="pending">Pending</option><option value="paid">Paid / received</option></SelectField>
        <SelectField label="Project" value={form.project_id} onChange={(value) => setForm({ ...form, project_id: value })}><option value="">No project selected</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</SelectField>
        <SelectField label="Client" value={form.client_id} onChange={(value) => setForm({ ...form, client_id: value })}><option value="">No client selected</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</SelectField>
        <InputField label="Category" value={form.category} onChange={(value) => setForm({ ...form, category: value })} placeholder="Materials, labor, contract…" />
        <InputField label="Due date / expense date" type="date" value={form.due_date} onChange={(value) => setForm({ ...form, due_date: value })} />
      </div>
      <label className="mt-4 block text-sm font-medium text-slate-600">Notes<textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600" /></label>
      <button disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}Add record</button>
    </form>

    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5 sm:px-6"><h2 className="text-lg font-bold text-[#142d4e]">Transactions <span className="font-normal text-slate-400">({records.length})</span></h2><p className="mt-1 text-sm text-slate-500">Recorded profit: <strong className={received - expenses >= 0 ? "text-green-700" : "text-red-700"}>{money(received - expenses)}</strong></p></div>
      {loading ? <div className="flex justify-center py-14"><Loader2 className="animate-spin text-green-700" /></div> : records.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">No financial records yet.</p> : <div className="divide-y divide-slate-100">{records.map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${record.kind === "income" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{record.kind === "income" ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</span><div className="min-w-0"><p className="truncate font-semibold text-[#142d4e]">{record.title}</p><p className="mt-1 truncate text-xs text-slate-500">{record.category || (record.kind === "income" ? "Payment" : "Expense")} · {record.project_id ? projectNames[record.project_id] || "Project" : "No project"}{record.client_id ? ` · ${clientNames[record.client_id] || "Client"}` : ""}{record.due_date ? ` · ${readableDate(record.due_date)}` : ""}</p></div></div><div className="flex items-center gap-4"><div className="text-right"><p className={`font-bold ${record.kind === "income" ? "text-green-700" : "text-slate-800"}`}>{record.kind === "expense" ? "−" : "+"}{money(Number(record.amount))}</p><span className={`text-xs font-semibold ${record.status === "paid" ? "text-green-700" : "text-amber-700"}`}>{record.status === "paid" ? "Paid" : "Pending"}</span></div><button onClick={() => setPaid(record)} disabled={busyId === record.id} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:border-green-500 hover:text-green-700">{busyId === record.id ? <Loader2 size={14} className="animate-spin" /> : record.status === "paid" ? "Mark pending" : "Mark paid"}</button><button onClick={() => deleteRecord(record)} disabled={busyId === record.id} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${record.title}`}><Trash2 size={16} /></button></div></div>)}</div>}</section>
  </>;
}

function Summary({ label, amount, tint, icon }: { label: string; amount: number; tint: string; icon: React.ReactNode }) { return <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><span className={`inline-flex rounded-lg p-2 ${tint}`}>{icon}</span><p className="mt-3 text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-[#142d4e]">{money(amount)}</p></div>; }
function InputField({ label, value, onChange, type = "text", required = false, ...rest }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string; min?: string; step?: string }) { return <label className="block text-sm font-medium text-slate-600">{label}<input type={type} value={value} required={required} placeholder={rest.placeholder} min={rest.min} step={rest.step} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600" /></label>; }
function SelectField({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) { return <label className="block text-sm font-medium text-slate-600">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600">{children}</select></label>; }
