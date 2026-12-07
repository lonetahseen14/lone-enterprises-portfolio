"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Handshake,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Partner } from "@/lib/partners";

const PUBLIC_BUCKET = "Projects Images";

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }
  return "Something went wrong. Please try again.";
}

function normalizeWebsiteUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const parsed = new URL(withProtocol);

  if (!/^https?:$/.test(parsed.protocol)) {
    throw new Error("Enter a valid website URL.");
  }

  return parsed.toString();
}

export default function AdminPartnersPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);

  useEffect(() => {
    async function initialize() {
      try {
        const { data, error: authError } = await supabase.auth.getUser();
        const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;

        if (authError || !data.user || !adminUid || data.user.id !== adminUid) {
          router.replace("/admin/login");
          return;
        }

        await fetchPartners();
      } catch (initializationError) {
        setError(getErrorMessage(initializationError));
        setLoading(false);
      }
    }

    initialize();
  }, [router]);

  async function fetchPartners() {
    setLoading(true);
    setError("");

    const { data, error: queryError } = await supabase
      .from("partners")
      .select("*")
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
    } else {
      setPartners((data ?? []) as Partner[]);
    }

    setLoading(false);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setCategory("");
    setDescription("");
    setWebsiteUrl("");
    setLogoFile(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function editPartner(partner: Partner) {
    setEditingId(partner.id);
    setName(partner.name);
    setCategory(partner.category ?? "");
    setDescription(partner.description ?? "");
    setWebsiteUrl(partner.website_url ?? "");
    setLogoFile(null);
    setError("");
    setSuccess("");
    if (fileInput.current) fileInput.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError("");

    if (!file) {
      setLogoFile(null);
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Partner logo must be a JPG, PNG, or WebP image.");
      event.target.value = "";
      setLogoFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Partner logo must be 5 MB or smaller.");
      event.target.value = "";
      setLogoFile(null);
      return;
    }

    setLogoFile(file);
  }

  async function uploadLogo(file: File) {
    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `partners/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from(PUBLIC_BUCKET)
      .upload(path, file, { cacheControl: "3600", upsert: false });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(path);
    return { path, url: data.publicUrl };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Enter the partner business name.");
      return;
    }

    setSaving(true);
    let newLogoPath: string | null = null;

    try {
      const website = normalizeWebsiteUrl(websiteUrl);
      const currentPartner = partners.find((partner) => partner.id === editingId);
      let logoUrl = currentPartner?.logo_url ?? null;
      let logoPath = currentPartner?.logo_path ?? null;

      if (logoFile) {
        const uploadedLogo = await uploadLogo(logoFile);
        logoUrl = uploadedLogo.url;
        logoPath = uploadedLogo.path;
        newLogoPath = uploadedLogo.path;
      }

      const partnerData = {
        name: name.trim(),
        category: category.trim() || null,
        description: description.trim() || null,
        website_url: website,
        logo_url: logoUrl,
        logo_path: logoPath,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("partners")
          .update(partnerData)
          .eq("id", editingId);
        if (updateError) throw updateError;

        if (newLogoPath && currentPartner?.logo_path) {
          await supabase.storage.from(PUBLIC_BUCKET).remove([currentPartner.logo_path]);
        }
        setSuccess("Partner updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("partners")
          .insert([partnerData]);
        if (insertError) throw insertError;
        setSuccess("Partner added successfully.");
      }

      resetForm();
      await fetchPartners();
    } catch (saveError) {
      if (newLogoPath) {
        try {
          await supabase.storage.from(PUBLIC_BUCKET).remove([newLogoPath]);
        } catch (cleanupError) {
          console.error("[PARTNER LOGO CLEANUP ERROR]", cleanupError);
        }
      }
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function deletePartner(partner: Partner) {
    if (!window.confirm(`Delete ${partner.name} from partners?`)) return;

    setError("");
    setSuccess("");
    setDeletingId(partner.id);

    try {
      const { error: deleteError } = await supabase
        .from("partners")
        .delete()
        .eq("id", partner.id);
      if (deleteError) throw deleteError;

      setPartners((current) => current.filter((item) => item.id !== partner.id));
      if (editingId === partner.id) resetForm();

      if (partner.logo_path) {
        const { error: storageError } = await supabase.storage
          .from(PUBLIC_BUCKET)
          .remove([partner.logo_path]);
        if (storageError) {
          setSuccess("Partner removed. Its old logo could not be deleted from storage.");
          return;
        }
      }

      setSuccess("Partner deleted successfully.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f6f9] text-[#182433]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-[#142d4e] hover:text-green-700">
            <ArrowLeft size={18} /> Back to dashboard
          </Link>
          <Link href="/partners" target="_blank" className="inline-flex items-center gap-2 text-sm font-semibold text-[#142d4e] hover:text-green-700">
            View partners page <ExternalLink size={16} />
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center gap-3 text-green-700">
          <Handshake size={24} />
          <p className="text-sm font-semibold uppercase tracking-wider">Partner management</p>
        </div>
        <h1 className="text-3xl font-bold text-[#142d4e] sm:text-4xl">Business Partners</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Add suppliers and business partners who help deliver your projects. Their profiles will appear on the website.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <form onSubmit={handleSubmit} className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-green-50 text-green-700">
                {editingId ? <Pencil size={20} /> : <Plus size={22} />}
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#142d4e]">
                  {editingId ? "Edit partner" : "Add a partner"}
                </h2>
                <p className="text-sm text-slate-500">Name and category are enough to get started.</p>
              </div>
            </div>

            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="partner-name">Business name</label>
            <input id="partner-name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="mb-5 w-full rounded-md border border-slate-300 px-3 py-3 text-sm outline-none focus:border-green-700" placeholder="Partner business name" />

            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="partner-category">Partner type</label>
            <input id="partner-category" maxLength={80} value={category} onChange={(event) => setCategory(event.target.value)} className="mb-5 w-full rounded-md border border-slate-300 px-3 py-3 text-sm outline-none focus:border-green-700" placeholder="e.g. Pipe supplier, materials supplier" />

            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="partner-description">Short description</label>
            <textarea id="partner-description" rows={4} maxLength={600} value={description} onChange={(event) => setDescription(event.target.value)} className="mb-5 w-full resize-y rounded-md border border-slate-300 px-3 py-3 text-sm outline-none focus:border-green-700" placeholder="How you work together" />

            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="partner-website">Website (optional)</label>
            <input id="partner-website" type="text" maxLength={200} value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} className="mb-5 w-full rounded-md border border-slate-300 px-3 py-3 text-sm outline-none focus:border-green-700" placeholder="example.com" />

            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="partner-logo">Logo (optional)</label>
            <input ref={fileInput} id="partner-logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleLogoChange} className="w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-600 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium" />
            <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP, up to 5 MB. Leave blank to use a simple icon.</p>

            {error && <p role="alert" className="mt-5 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {success && <p role="status" className="mt-5 rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</p>}

            <div className="mt-6 flex gap-3">
              <button type="submit" disabled={saving} className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Pencil size={17} /> : <Plus size={18} />}
                {saving ? "Saving..." : editingId ? "Save changes" : "Add partner"}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <X size={17} /> Cancel
                </button>
              )}
            </div>
          </form>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#142d4e]">Added partners</h2>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-600">{partners.length}</span>
            </div>

            {loading ? (
              <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-slate-500">
                <Loader2 className="mr-2 animate-spin" size={18} /> Loading partners...
              </div>
            ) : partners.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Building2 className="mx-auto text-slate-400" size={34} />
                <p className="mt-3 font-semibold text-[#142d4e]">No partners added yet</p>
                <p className="mt-1 text-sm text-slate-500">Your first partner will appear here and on the website.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {partners.map((partner) => (
                  <article key={partner.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-50 p-2">
                      {partner.logo_url ? (
                        <Image src={partner.logo_url} alt={`${partner.name} logo`} width={100} height={60} unoptimized className="max-h-12 w-auto object-contain" />
                      ) : (
                        <Handshake className="text-green-700" size={28} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-[#142d4e]">{partner.name}</h3>
                      <p className="mt-0.5 text-sm font-medium text-green-700">{partner.category || "Business partner"}</p>
                      {partner.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{partner.description}</p>}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => editPartner(partner)} aria-label={`Edit ${partner.name}`} className="rounded-md border border-slate-300 p-2.5 text-[#142d4e] hover:bg-slate-50">
                        <Pencil size={17} />
                      </button>
                      <button type="button" onClick={() => deletePartner(partner)} disabled={deletingId === partner.id} aria-label={`Delete ${partner.name}`} className="rounded-md border border-red-200 p-2.5 text-red-600 hover:bg-red-50 disabled:opacity-50">
                        {deletingId === partner.id ? <Loader2 size={17} className="animate-spin" /> : <Trash2 size={17} />}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
