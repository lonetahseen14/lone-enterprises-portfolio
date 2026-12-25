"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, FileText, Loader2, Mail, MapPin, Pencil, Phone, Plus, Save, Trash2, UploadCloud, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { FinancialRecord, OwnerClient, OwnerProject, money, readableDate } from "@/lib/owner";

type ClientDocument = { id: string; file_name: string; storage_path: string; client_id: string; created_at: string };
type ClientForm = Omit<OwnerClient, "id" | "created_at">;
const blankClient: ClientForm = { name: "", company: "", email: "", phone: "", address: "", notes: "" };

export default function OwnerClientsPage() {
  const [clients, setClients] = useState<OwnerClient[]>([]);
  const [projects, setProjects] = useState<OwnerProject[]>([]);
  const [records, setRecords] = useState<FinancialRecord[]>([]);
  const [documents, setDocuments] = useState<ClientDocument[]>([]);
  const [form, setForm] = useState<ClientForm>(blankClient);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const [clientsResult, projectsResult, financeResult, documentsResult] = await Promise.all([
      supabase.from("clients").select("*").order("created_at", { ascending: false }),
      supabase.from("projects").select("id,title,description,location,category,image_urls,status,progress,client_id,created_at,updated_at"),
      supabase.from("financial_records").select("id,kind,title,amount,status,category,project_id,client_id,due_date,notes,created_at"),
      supabase.from("owner_documents").select("id,file_name,storage_path,client_id,created_at").not("client_id", "is", null).order("created_at", { ascending: false }),
    ]);
    const loadError = clientsResult.error || projectsResult.error || financeResult.error || documentsResult.error;
    if (loadError) setError(loadError.message);
    else {
      setClients((clientsResult.data ?? []) as OwnerClient[]);
      setProjects((projectsResult.data ?? []) as OwnerProject[]);
      setRecords((financeResult.data ?? []) as FinancialRecord[]);
      setDocuments((documentsResult.data ?? []) as ClientDocument[]);
      setError("");
    }
    setLoading(false);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function startEdit(client: OwnerClient) {
    setEditingId(client.id);
    setForm({ name: client.name, company: client.company ?? "", email: client.email ?? "", phone: client.phone ?? "", address: client.address ?? "", notes: client.notes ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function clearForm() { setForm(blankClient); setEditingId(null); }

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value?.trim() || null]));
    const result = editingId
      ? await supabase.from("clients").update({ ...values, updated_at: new Date().toISOString() }).eq("id", editingId)
      : await supabase.from("clients").insert(values);
    if (result.error) setError(result.error.message);
    else { setNotice(editingId ? "Client details updated." : "Client added."); clearForm(); await load(); }
    setSaving(false);
  }

  async function deleteClient(client: OwnerClient) {
    if (!window.confirm(`Delete client ${client.name}? Linked project and finance records will remain, with the client link removed.`)) return;
    setBusy(client.id); setError("");
    const { error: deleteError } = await supabase.from("clients").delete().eq("id", client.id);
    if (deleteError) setError(deleteError.message);
    else { setClients((current) => current.filter((item) => item.id !== client.id)); setDocuments((current) => current.filter((item) => item.client_id !== client.id)); }
    setBusy("");
  }

  async function uploadDocument(clientId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setError("Choose a document smaller than 20 MB."); return; }
    setBusy(`upload-${clientId}`); setError("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError("Please sign in again before uploading."); setBusy(""); return; }
    const path = `${user.id}/clients/${clientId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from("owner-documents").upload(path, file, { contentType: file.type || "application/octet-stream" });
    if (uploadError) setError(uploadError.message);
    else {
      const { data, error: insertError } = await supabase.from("owner_documents").insert({ file_name: file.name, storage_path: path, client_id: clientId }).select("id,file_name,storage_path,client_id,created_at").single();
      if (insertError) { await supabase.storage.from("owner-documents").remove([path]); setError(insertError.message); }
      else setDocuments((current) => [data as ClientDocument, ...current]);
    }
    setBusy("");
  }

  async function openDocument(document: ClientDocument) {
    const { data, error: signedError } = await supabase.storage.from("owner-documents").createSignedUrl(document.storage_path, 60);
    if (signedError) setError(signedError.message);
    else window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteDocument(document: ClientDocument) {
    if (!window.confirm(`Delete ${document.file_name}?`)) return;
    const { error: deleteError } = await supabase.from("owner_documents").delete().eq("id", document.id);
    if (deleteError) setError(deleteError.message);
    else { await supabase.storage.from("owner-documents").remove([document.storage_path]); setDocuments((current) => current.filter((item) => item.id !== document.id)); }
  }

  return <>
    <div className="mb-6"><Link href="/owner" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-green-700"><ArrowLeft size={16} />Dashboard</Link><h1 className="text-3xl font-bold text-[#142d4e]">Clients</h1><p className="mt-2 text-sm text-slate-500">Client contacts, linked projects, payment status and private files.</p></div>
    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    <form onSubmit={saveClient} className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#142d4e]">{editingId ? "Edit client" : "Add a client"}</h2><p className="mt-1 text-sm text-slate-500">Keep contact information and notes together.</p></div>{editingId && <button type="button" onClick={clearForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Cancel editing"><X size={19} /></button>}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client name *" value={form.name} required onChange={(value) => setForm({ ...form, name: value })} />
        <Field label="Company" value={form.company ?? ""} onChange={(value) => setForm({ ...form, company: value })} />
        <Field label="Email" value={form.email ?? ""} type="email" onChange={(value) => setForm({ ...form, email: value })} />
        <Field label="Phone" value={form.phone ?? ""} type="tel" onChange={(value) => setForm({ ...form, phone: value })} />
        <Field label="Address" value={form.address ?? ""} onChange={(value) => setForm({ ...form, address: value })} />
        <label className="block text-sm font-medium text-slate-600">Notes<textarea value={form.notes ?? ""} onChange={(event) => setForm({ ...form, notes: event.target.value })} rows={2} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600" /></label>
      </div>
      <button disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : editingId ? <Save size={16} /> : <Plus size={16} />}{editingId ? "Save changes" : "Add client"}</button>
    </form>

    {loading ? <div className="flex justify-center py-16"><Loader2 className="animate-spin text-green-700" /></div> : clients.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">Your client list is empty. Add a client above.</div> : <div className="grid gap-4 xl:grid-cols-2">{clients.map((client) => {
      const clientProjects = projects.filter((project) => project.client_id === client.id);
      const clientRecords = records.filter((record) => record.client_id === client.id);
      const paid = clientRecords.filter((record) => record.kind === "income" && record.status === "paid").reduce((sum, record) => sum + Number(record.amount), 0);
      const pending = clientRecords.filter((record) => record.kind === "income" && record.status === "pending").reduce((sum, record) => sum + Number(record.amount), 0);
      const clientDocs = documents.filter((document) => document.client_id === client.id);
      return <article key={client.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Building2 size={21} /></span><div className="min-w-0"><h2 className="truncate text-lg font-bold text-[#142d4e]">{client.name}</h2><p className="truncate text-sm text-slate-500">{client.company || "Individual client"}</p></div></div><div className="flex gap-1"><button onClick={() => startEdit(client)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={`Edit ${client.name}`}><Pencil size={17} /></button><button onClick={() => deleteClient(client)} disabled={busy === client.id} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${client.name}`}>{busy === client.id ? <Loader2 size={17} className="animate-spin" /> : <Trash2 size={17} />}</button></div></div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">{client.email && <p className="flex items-center gap-2"><Mail size={15} />{client.email}</p>}{client.phone && <p className="flex items-center gap-2"><Phone size={15} />{client.phone}</p>}{client.address && <p className="flex items-center gap-2"><MapPin size={15} />{client.address}</p>}</div>
        <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Paid</p><p className="mt-1 font-bold text-green-700">{money(paid)}</p></div><div className="rounded-lg bg-amber-50 p-3"><p className="text-xs text-amber-800">Pending</p><p className="mt-1 font-bold text-amber-800">{money(pending)}</p></div></div>
        <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-bold text-[#142d4e]">Project history <span className="font-normal text-slate-400">({clientProjects.length})</span></h3>{clientProjects.length === 0 ? <p className="mt-2 text-sm text-slate-500">Link projects from the Projects page.</p> : <ul className="mt-2 space-y-2">{clientProjects.map((project) => <li key={project.id} className="flex items-center justify-between gap-3 text-sm"><Link href="/owner/projects" className="font-medium text-green-700 hover:underline">{project.title}</Link><span className="shrink-0 text-xs capitalize text-slate-500">{project.status}</span></li>)}</ul>}</div>
        <div className="mt-4 border-t border-slate-100 pt-4"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-[#142d4e]">Client documents ({clientDocs.length})</h3><label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-green-700 hover:text-[#142d4e]"><UploadCloud size={15} />Upload<input type="file" className="hidden" onChange={(event) => uploadDocument(client.id, event)} /></label></div>{clientDocs.map((document) => <div key={document.id} className="mt-2 flex items-center justify-between gap-2 text-sm"><button onClick={() => openDocument(document)} className="flex min-w-0 items-center gap-2 truncate text-green-700 hover:underline"><FileText size={14} className="shrink-0" />{document.file_name}</button><button onClick={() => deleteDocument(document)} className="rounded p-1 text-slate-400 hover:text-red-600" aria-label={`Delete ${document.file_name}`}><X size={14} /></button></div>)}</div>
        {client.notes && <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><span className="font-semibold">Notes:</span> {client.notes}</p>}
        <p className="mt-4 text-xs text-slate-400">Added {readableDate(client.created_at)}</p>
      </article>;
    })}</div>}
  </>;
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return <label className="block text-sm font-medium text-slate-600">{label}<input type={type} value={value} required={required} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-green-600" /></label>;
}
