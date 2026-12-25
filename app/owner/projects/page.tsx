"use client";

import Link from "next/link";
import { ChangeEvent, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, FileText, Loader2, Plus, Save, UploadCloud, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { OwnerProject, ProjectStatus, readableDate } from "@/lib/owner";

type OwnerDocument = { id: string; file_name: string; storage_path: string; project_id: string; created_at: string };
type ProjectDraft = { status: ProjectStatus; progress: number; client_id: string | null };
type ClientOption = { id: string; name: string; company: string | null };

export default function OwnerProjectsPage() {
  const [projects, setProjects] = useState<OwnerProject[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ProjectDraft>>({});
  const [documents, setDocuments] = useState<OwnerDocument[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const [projectsResponse, documentsResponse, clientsResponse] = await Promise.all([
      supabase.from("projects").select("id,title,description,location,category,image_urls,status,progress,client_id,updated_at,created_at").order("created_at", { ascending: false }),
      supabase.from("owner_documents").select("id,file_name,storage_path,project_id,created_at").not("project_id", "is", null).order("created_at", { ascending: false }),
      supabase.from("clients").select("id,name,company").order("name"),
    ]);

    const loadError = projectsResponse.error || documentsResponse.error || clientsResponse.error;
    if (loadError) setError(loadError.message);
    else {
      const rows = (projectsResponse.data ?? []) as OwnerProject[];
      setProjects(rows);
      setDrafts(Object.fromEntries(rows.map((project) => [project.id, { status: project.status, progress: project.progress, client_id: project.client_id }])));
      setDocuments((documentsResponse.data ?? []) as OwnerDocument[]);
      setClients((clientsResponse.data ?? []) as ClientOption[]);
      setError("");
    }
    setLoading(false);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function saveProject(projectId: string) {
    setBusy(projectId); setError(""); setNotice("");
    const draft = drafts[projectId];
    const updatedAt = new Date().toISOString();
    const { data: savedProject, error: saveError } = await supabase.from("projects").update({ ...draft, updated_at: updatedAt }).eq("id", projectId).select("id").maybeSingle();
    if (saveError) setError(saveError.message);
    else if (!savedProject) setError("No project was updated. Apply supabase/migrations/20261225010000_enable_owner_project_updates.sql in Supabase, then try again.");
    else {
      setProjects((current) => current.map((item) => item.id === projectId ? { ...item, ...draft, updated_at: updatedAt } : item));
      setNotice("Project status and progress saved.");
    }
    setBusy("");
  }

  async function uploadDocument(projectId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setError("Choose a document smaller than 20 MB."); return; }
    setBusy(`upload-${projectId}`); setError(""); setNotice("");
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) { setError("Please sign in again before uploading."); setBusy(""); return; }
    const path = `${user.id}/${projectId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: storageError } = await supabase.storage.from("owner-documents").upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
    if (storageError) { setError(storageError.message); setBusy(""); return; }
    const { data, error: insertError } = await supabase.from("owner_documents").insert({ file_name: file.name, storage_path: path, project_id: projectId }).select("id,file_name,storage_path,project_id,created_at").single();
    if (insertError) {
      await supabase.storage.from("owner-documents").remove([path]);
      setError(insertError.message);
    } else {
      setDocuments((current) => [data as OwnerDocument, ...current]);
      setNotice("Private project document uploaded.");
    }
    setBusy("");
  }

  async function openDocument(document: OwnerDocument) {
    const { data, error: signedError } = await supabase.storage.from("owner-documents").createSignedUrl(document.storage_path, 60);
    if (signedError) { setError(signedError.message); return; }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteDocument(document: OwnerDocument) {
    if (!window.confirm(`Delete ${document.file_name}?`)) return;
    setBusy(document.id); setError("");
    const { error: deleteError } = await supabase.from("owner_documents").delete().eq("id", document.id);
    if (deleteError) setError(deleteError.message);
    else {
      await supabase.storage.from("owner-documents").remove([document.storage_path]);
      setDocuments((current) => current.filter((item) => item.id !== document.id));
    }
    setBusy("");
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><Link href="/owner" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-green-700"><ArrowLeft size={16} />Dashboard</Link><h1 className="text-3xl font-bold text-[#142d4e]">Projects</h1><p className="mt-2 text-sm text-slate-500">Update status, track progress and store private project files.</p></div>
        <Link href="/admin/projects" className="inline-flex items-center gap-2 rounded-lg bg-[#142d4e] px-4 py-3 text-sm font-semibold text-white hover:bg-green-700"><Plus size={17} />New project</Link>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {loading ? <div className="flex justify-center py-24"><Loader2 className="animate-spin text-green-700" /></div> : projects.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center"><p className="font-semibold text-[#142d4e]">No projects yet</p><p className="mt-1 text-sm text-slate-500">Add the first project to start tracking it here.</p></div> : <div className="space-y-4">{projects.map((project) => {
        const draft = drafts[project.id] ?? { status: project.status, progress: project.progress, client_id: project.client_id };
        const projectDocs = documents.filter((document) => document.project_id === project.id);
        return <article key={project.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="grid lg:grid-cols-[190px_1fr]">
            {project.image_urls?.[0] ? <img src={project.image_urls[0]} alt={project.title} className="h-44 w-full object-cover lg:h-full" /> : <div className="flex h-44 items-center justify-center bg-slate-100 text-slate-400 lg:h-full"><BriefcasePlaceholder /></div>}
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-green-700">{project.category || "Project"}</p><h2 className="mt-1 text-xl font-bold text-[#142d4e]">{project.title}</h2><p className="mt-1 text-sm text-slate-500">{project.location || "Location not set"} · Updated {readableDate(project.updated_at || project.created_at)}</p></div><Link href="/admin/projects" className="text-sm font-semibold text-green-700 hover:text-[#142d4e]">Edit details</Link></div>
              {project.description && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{project.description}</p>}
              <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="block text-xs font-semibold text-slate-600">Project status<select value={draft.status} onChange={(event) => setDrafts((current) => ({ ...current, [project.id]: { ...draft, status: event.target.value as ProjectStatus } }))} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"><option value="pending">Pending</option><option value="active">Active</option><option value="completed">Completed</option></select></label>
                <label className="block text-xs font-semibold text-slate-600">Progress: {draft.progress}%<input type="range" min="0" max="100" value={draft.progress} onChange={(event) => setDrafts((current) => ({ ...current, [project.id]: { ...draft, progress: Number(event.target.value) } }))} className="mt-3 block w-full accent-green-700" /></label>
                <button onClick={() => saveProject(project.id)} disabled={busy === project.id} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60">{busy === project.id ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Save</button>
              </div>
              <label className="mt-4 block max-w-md text-xs font-semibold text-slate-600">Linked client<select value={draft.client_id ?? ""} onChange={(event) => setDrafts((current) => ({ ...current, [project.id]: { ...draft, client_id: event.target.value || null } }))} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800"><option value="">No client linked</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}{client.company ? ` · ${client.company}` : ""}</option>)}</select></label>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3"><button onClick={() => setExpanded(expanded === project.id ? null : project.id)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#142d4e]"><FileText size={17} />Project documents ({projectDocs.length})</button><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-green-600 hover:text-green-700">{busy === `upload-${project.id}` ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}Upload document<input type="file" className="hidden" onChange={(event) => uploadDocument(project.id, event)} /></label></div>
                {expanded === project.id && <div className="mt-3 divide-y divide-slate-100 rounded-lg bg-slate-50 px-3">{projectDocs.length === 0 ? <p className="py-4 text-sm text-slate-500">No project files have been added.</p> : projectDocs.map((document) => <div key={document.id} className="flex items-center justify-between gap-3 py-3"><button onClick={() => openDocument(document)} className="flex min-w-0 items-center gap-2 text-left text-sm font-medium text-green-700 hover:underline"><FileText size={16} className="shrink-0" /><span className="truncate">{document.file_name}</span><ExternalLink size={13} className="shrink-0" /></button><button onClick={() => deleteDocument(document)} disabled={busy === document.id} aria-label={`Delete ${document.file_name}`} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700">{busy === document.id ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}</button></div>)}</div>}
                <p className="mt-2 text-xs text-slate-400">Documents are private and only accessible after owner sign-in.</p>
              </div>
            </div>
          </div>
        </article>;
      })}</div>}
    </>
  );
}

function BriefcasePlaceholder() { return <BriefcaseIcon />; }
function BriefcaseIcon() { return <span className="text-3xl" aria-hidden="true">▣</span>; }
