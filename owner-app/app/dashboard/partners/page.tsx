"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { ExternalLink, Handshake, ImagePlus, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Partner = { id: string; name: string; category: string | null; description: string | null; website_url: string | null; logo_url: string | null; logo_path: string | null; created_at: string };
type Draft = { name: string; category: string; description: string; website_url: string };
const blank: Draft = { name: "", category: "", description: "", website_url: "" };
const BUCKET = "Projects Images";

function normalizeWebsite(value: string) {
  const text = value.trim();
  if (!text) return null;
  const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Enter a valid website address.");
  return url.toString();
}

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  async function loadPartners() {
    setLoading(true);
    const { data, error: loadError } = await supabase.from("partners").select("*").order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else { setPartners((data ?? []) as Partner[]); setError(""); }
    setLoading(false);
  }
  useEffect(() => { const timer = window.setTimeout(() => void loadPartners(), 0); return () => window.clearTimeout(timer); }, []);
  useEffect(() => {
    if (!logoFile) { setLogoPreview(""); return; }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  function resetForm() {
    setDraft(blank); setLogoFile(null); setEditingId(null);
    if (fileInput.current) fileInput.current.value = "";
  }
  function startEdit(partner: Partner) {
    setEditingId(partner.id);
    setDraft({ name: partner.name, category: partner.category ?? "", description: partner.description ?? "", website_url: partner.website_url ?? "" });
    setLogoFile(null); setError(""); setNotice("");
    document.getElementById("partner-form")?.scrollIntoView({ behavior: "smooth" });
  }
  function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPG, PNG or WebP logo."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Logo file must be 5 MB or smaller."); return; }
    setLogoFile(file); setError("");
  }

  async function savePartner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    let uploadedPath: string | null = null;
    try {
      const oldPartner = partners.find((partner) => partner.id === editingId);
      let logoUrl = oldPartner?.logo_url ?? null;
      let logoPath = oldPartner?.logo_path ?? null;
      if (logoFile) {
        const extension = logoFile.name.split(".").pop()?.toLowerCase() || "png";
        uploadedPath = `partners/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(uploadedPath, logoFile, { cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;
        logoPath = uploadedPath;
        logoUrl = supabase.storage.from(BUCKET).getPublicUrl(uploadedPath).data.publicUrl;
      }
      const values = {
        name: draft.name.trim(),
        category: draft.category.trim() || null,
        description: draft.description.trim() || null,
        website_url: normalizeWebsite(draft.website_url),
        logo_url: logoUrl,
        logo_path: logoPath,
      };
      const result = editingId
        ? await supabase.from("partners").update(values).eq("id", editingId)
        : await supabase.from("partners").insert(values);
      if (result.error) throw result.error;
      if (uploadedPath && oldPartner?.logo_path) await supabase.storage.from(BUCKET).remove([oldPartner.logo_path]);
      setNotice(editingId ? "Partner details updated." : "Partner added.");
      resetForm();
      await loadPartners();
    } catch (saveError) {
      if (uploadedPath) await supabase.storage.from(BUCKET).remove([uploadedPath]);
      setError(saveError instanceof Error ? saveError.message : "Partner could not be saved.");
    }
    setSaving(false);
  }

  async function deletePartner(partner: Partner) {
    if (!window.confirm(`Delete ${partner.name} from partners?`)) return;
    setBusyId(partner.id); setError(""); setNotice("");
    const { error: deleteError } = await supabase.from("partners").delete().eq("id", partner.id);
    if (deleteError) setError(deleteError.message);
    else {
      setPartners((current) => current.filter((item) => item.id !== partner.id));
      if (editingId === partner.id) resetForm();
      if (partner.logo_path) {
        const { error: storageError } = await supabase.storage.from(BUCKET).remove([partner.logo_path]);
        if (storageError) setNotice("Partner deleted, but its old logo could not be removed from storage.");
        else setNotice("Partner deleted.");
      } else setNotice("Partner deleted.");
    }
    setBusyId("");
  }

  const fieldClass = "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#182433] outline-none transition placeholder:text-gray-400 focus:border-[#23834b] focus:ring-4 focus:ring-[#23834b]/10";
  return <>
    <div className="relative mb-7 overflow-hidden rounded-2xl bg-[#102744] p-6 text-white shadow-lg sm:p-8"><div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" /><div className="relative flex items-center justify-between gap-5"><div><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-green-200"><span className="h-2 w-2 rounded-full bg-[#00d084]" /> PARTNER NETWORK</p><h1 className="text-2xl font-extrabold sm:text-3xl">Business <span className="text-[#00d084]">Partners</span></h1><p className="mt-2 text-sm text-white/65">Manage suppliers and business partners in one place.</p></div><div className="hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 sm:flex"><Handshake className="text-[#00d084]" size={28} /></div></div></div>
    <div className="mb-5"><p className="text-xs font-bold tracking-[0.18em] text-[#23834b]">PARTNER DIRECTORY</p><h2 className="mt-2 text-2xl font-extrabold text-[#142d4e]">All partners</h2><p className="mt-2 text-sm text-gray-500">{partners.length} {partners.length === 1 ? "partner" : "partners"} in your workspace</p></div>
    {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
    <form id="partner-form" onSubmit={savePartner} className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="text-xs font-bold tracking-wider text-[#23834b]">{editingId ? "UPDATE DETAILS" : "GET STARTED"}</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">{editingId ? "Edit partner" : "Add a partner"}</h2><p className="mt-1 text-xs text-gray-400">Add business details, website and logo.</p></div>{editingId && <button type="button" onClick={resetForm} aria-label="Cancel editing" className="rounded-lg border border-gray-200 p-2 text-gray-500"><X size={18} /></button>}</div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-gray-600">Partner name *<input required maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={fieldClass} placeholder="Business or supplier name" /></label><label className="text-xs font-semibold text-gray-600">Category<input maxLength={120} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className={fieldClass} placeholder="e.g. Materials supplier" /></label><label className="text-xs font-semibold text-gray-600">Website<input type="text" maxLength={300} value={draft.website_url} onChange={(event) => setDraft({ ...draft, website_url: event.target.value })} className={fieldClass} placeholder="example.com" /></label><div className="text-xs font-semibold text-gray-600">Partner logo<div className="mt-2 flex items-center gap-4 rounded-xl border border-dashed border-gray-300 bg-[#fafbfc] p-3">{logoPreview || partners.find((partner) => partner.id === editingId)?.logo_url ? <img src={logoPreview || partners.find((partner) => partner.id === editingId)?.logo_url || ""} alt="Partner logo preview" className="h-16 w-16 rounded-lg bg-white object-contain p-1" /> : <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-[#eaf5f0] text-[#23834b]"><ImagePlus size={23} /></div>}<div><button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-[#142d4e] hover:border-[#23834b] hover:text-[#23834b]"><ImagePlus size={16} />Choose logo</button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseLogo} className="hidden" /><p className="mt-1 text-[11px] font-normal text-gray-400">JPG, PNG or WebP · up to 5 MB</p></div></div></div><label className="text-xs font-semibold text-gray-600 sm:col-span-2">Description<textarea rows={3} maxLength={2000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className={fieldClass} placeholder="What this partner provides" /></label></div>
      <div className="mt-4 flex gap-3"><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1d4772] disabled:opacity-60">{saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Pencil size={16} /> : <Plus size={17} />}{editingId ? "Save changes" : "Add partner"}</button>{editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600">Cancel</button>}</div>
    </form>
    {loading ? <div className="flex justify-center rounded-2xl bg-white py-20"><Loader2 className="animate-spin text-[#23834b]" /></div> : partners.length === 0 ? <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-14 text-center"><Handshake className="mx-auto text-[#23834b]" size={30} /><p className="mt-3 text-sm font-semibold text-[#142d4e]">No partners yet</p><p className="mt-1 text-xs text-gray-400">Add your first partner using the form above.</p></div> : <div className="grid gap-5 xl:grid-cols-2">{partners.map((partner) => <article key={partner.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{partner.logo_url ? <img src={partner.logo_url} alt={`${partner.name} logo`} className="h-14 w-14 rounded-xl border border-gray-100 bg-white object-contain p-1" /> : <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#eaf5f0] text-[#23834b]"><Handshake size={24} /></span>}<div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-[#23834b]">{partner.category || "Business partner"}</p><h3 className="mt-1 truncate text-lg font-bold text-[#142d4e]">{partner.name}</h3></div></div><div className="flex gap-1"><button onClick={() => startEdit(partner)} aria-label={`Edit ${partner.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><Pencil size={16} /></button><button onClick={() => void deletePartner(partner)} disabled={busyId === partner.id} aria-label={`Delete ${partner.name}`} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600">{busyId === partner.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button></div></div>{partner.description && <p className="mt-4 text-sm leading-6 text-gray-500">{partner.description}</p>}{partner.website_url && <a href={partner.website_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#23834b] hover:text-[#142d4e]">Visit website <ExternalLink size={15} /></a>}</article>)}</div>}
  </>;
}
