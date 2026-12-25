"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  CircleAlert,
  FolderKanban,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Status = "pending" | "active" | "completed";
type Project = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  category: string | null;
  image_urls: string[] | null;
  original_paths: (string | null)[] | null;
  status: Status;
  progress: number;
  created_at: string;
};
type Draft = {
  title: string;
  description: string;
  location: string;
  category: string;
  status: Status;
  progress: number;
};

const blankDraft: Draft = {
  title: "",
  description: "",
  location: "",
  category: "Civil Construction",
  status: "pending",
  progress: 0,
};

const statusStyle: Record<Status, string> = {
  pending: "bg-amber-50 text-amber-700",
  active: "bg-[#eaf5f0] text-[#23834b]",
  completed: "bg-blue-50 text-blue-700",
};

const PUBLIC_BUCKET = "Projects Images";
const PRIVATE_BUCKET = "Project Originals";

type UploadedCover = { url: string; publicPath: string; originalPath: string };

function getExtension(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase();
  return extension && /^[a-z0-9]+$/.test(extension) ? extension : "jpg";
}

async function createWatermarkedImage(file: File): Promise<Blob> {
  const source = await createImageBitmap(file);
  const logo = new Image();
  logo.src = "/logo.png";
  await new Promise<void>((resolve, reject) => {
    logo.onload = () => resolve();
    logo.onerror = () => reject(new Error("Company logo could not be loaded."));
  });

  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d");
  if (!context) {
    source.close();
    throw new Error("This image could not be processed.");
  }
  context.drawImage(source, 0, 0);
  const watermarkWidth = canvas.width * 0.12;
  const watermarkHeight = watermarkWidth * (logo.naturalHeight / logo.naturalWidth);
  const padding = Math.max(8, Math.round(canvas.width * 0.015));
  context.save();
  context.globalAlpha = 0.75;
  context.drawImage(logo, canvas.width - watermarkWidth - padding, canvas.height - watermarkHeight - padding, watermarkWidth, watermarkHeight);
  context.restore();
  source.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Watermarked image could not be created.")), "image/jpeg", 0.92);
  });
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadProjects() {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from("projects")
      .select("id,title,description,location,category,image_urls,original_paths,status,progress,created_at")
      .order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else {
      setProjects((data ?? []) as Project[]);
      setError("");
    }
    setLoading(false);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProjects(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(selectedImage);
    setImagePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);

  function editProject(project: Project) {
    setEditingId(project.id);
    setDraft({
      title: project.title,
      description: project.description ?? "",
      location: project.location ?? "",
      category: project.category ?? "Civil Construction",
      status: project.status,
      progress: project.progress ?? 0,
    });
    setSelectedImage(null);
    setError("");
    setNotice("");
    document.getElementById("project-form")?.scrollIntoView({ behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(blankDraft);
    setSelectedImage(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Choose an image that is 10 MB or smaller.");
      return;
    }
    setError("");
    setSelectedImage(file);
  }

  async function uploadCover(file: File): Promise<UploadedCover> {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Please sign in again before uploading.");

    const id = crypto.randomUUID();
    const originalPath = `${id}.${getExtension(file.name)}`;
    const publicPath = `${id}-watermarked.jpg`;
    const { error: originalError } = await supabase.storage.from(PRIVATE_BUCKET).upload(originalPath, file, { cacheControl: "3600", upsert: false });
    if (originalError) throw new Error(`Original image upload failed: ${originalError.message}`);

    try {
      const watermarked = await createWatermarkedImage(file);
      const { error: publicError } = await supabase.storage.from(PUBLIC_BUCKET).upload(publicPath, new File([watermarked], publicPath, { type: "image/jpeg" }), { cacheControl: "3600", upsert: false, contentType: "image/jpeg" });
      if (publicError) throw new Error(`Project image upload failed: ${publicError.message}`);
      const { data } = supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(publicPath);
      return { url: data.publicUrl, publicPath, originalPath };
    } catch (uploadError) {
      await supabase.storage.from(PRIVATE_BUCKET).remove([originalPath]);
      throw uploadError;
    }
  }

  function publicPathFromUrl(url: string) {
    const marker = `/storage/v1/object/public/${PUBLIC_BUCKET}/`;
    const index = url.indexOf(marker);
    return index < 0 ? null : decodeURIComponent(url.slice(index + marker.length));
  }

  async function removeImageFiles(publicPaths: string[], originalPaths: string[]) {
    if (publicPaths.length) await supabase.storage.from(PUBLIC_BUCKET).remove(publicPaths);
    if (originalPaths.length) await supabase.storage.from(PRIVATE_BUCKET).remove(originalPaths);
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    if (!editingId && !selectedImage) {
      setError("Please choose a project image.");
      setSaving(false);
      return;
    }
    let uploaded: UploadedCover | null = null;
    try {
      if (selectedImage) uploaded = await uploadCover(selectedImage);
      const oldProject = projects.find((project) => project.id === editingId);
      const oldImages = oldProject?.image_urls ?? [];
      const oldOriginals = oldProject?.original_paths ?? [];
      const imageUrls = uploaded ? [uploaded.url, ...oldImages.slice(1)] : oldImages;
      const originalPaths = uploaded ? [uploaded.originalPath, ...oldOriginals.slice(1)] : oldOriginals;
      const values = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      location: draft.location.trim(),
      category: draft.category.trim(),
      image_urls: imageUrls,
      original_paths: originalPaths,
      status: draft.status,
      progress: Number(draft.progress),
      };
      const result = editingId
        ? await supabase.from("projects").update(values).eq("id", editingId)
        : await supabase.from("projects").insert(values);
      if (result.error) throw result.error;

      if (uploaded && oldProject) {
        const oldCoverPath = oldImages[0] ? publicPathFromUrl(oldImages[0]) : null;
        const oldOriginalPath = oldOriginals[0];
        await removeImageFiles(oldCoverPath ? [oldCoverPath] : [], oldOriginalPath ? [oldOriginalPath] : []);
      }
      setNotice(editingId ? "Project updated." : "Project added.");
      cancelEdit();
      await loadProjects();
    } catch (saveError) {
      if (uploaded) await removeImageFiles([uploaded.publicPath], [uploaded.originalPath]);
      setError(saveError instanceof Error ? saveError.message : "Project could not be saved.");
    }
    setSaving(false);
  }

  async function deleteProject(project: Project) {
    if (!window.confirm(`Delete “${project.title}” permanently?`)) return;
    setBusyId(project.id);
    setError("");
    setNotice("");
    const { error: deleteError } = await supabase
      .from("projects")
      .delete()
      .eq("id", project.id);
    if (deleteError) setError(deleteError.message);
    else {
      const publicPaths = (project.image_urls ?? []).map(publicPathFromUrl).filter((path): path is string => Boolean(path));
      const originalPaths = (project.original_paths ?? []).filter((path): path is string => Boolean(path));
      await removeImageFiles(publicPaths, originalPaths);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (editingId === project.id) cancelEdit();
      setNotice("Project deleted.");
    }
    setBusyId(null);
  }

  async function saveTracking(project: Project, status: Status, progress: number) {
    setBusyId(project.id);
    setError("");
    const { error: updateError } = await supabase
      .from("projects")
      .update({ status, progress })
      .eq("id", project.id);
    if (updateError) setError(updateError.message);
    else {
      setProjects((current) => current.map((item) => item.id === project.id ? { ...item, status, progress } : item));
      setNotice("Project progress saved.");
    }
    setBusyId(null);
  }

  function updateDraft<Key extends keyof Draft>(key: Key, value: Draft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  const fieldClass = "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#182433] outline-none transition placeholder:text-gray-400 focus:border-[#23834b] focus:ring-4 focus:ring-[#23834b]/10";

  return (
    <>
      <div className="relative mb-7 overflow-hidden rounded-2xl bg-[#102744] p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="absolute -bottom-20 right-28 h-40 w-40 rounded-full bg-[#00c982]/10 blur-3xl" />
        <div className="relative flex items-center justify-between gap-5">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-green-200">
              <span className="h-2 w-2 rounded-full bg-[#00d084]" /> PROJECT TRACKING
            </p>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Projects <span className="text-[#00d084]">Management</span></h1>
            <p className="mt-2 text-sm text-white/65">Add projects, update details and track progress from one place.</p>
          </div>
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 sm:flex"><img src="/logo.png" alt="LONE ENTERPRISES logo" className="h-full w-full object-contain" /></div>
        </div>
      </div>

      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-[#23834b]">PROJECT WORKSPACE</p>
          <h2 className="mt-2 text-2xl font-extrabold text-[#142d4e]">All projects</h2>
          <p className="mt-2 text-sm text-gray-500">{projects.length} {projects.length === 1 ? "project" : "projects"} in your workspace</p>
        </div>
        <button type="button" onClick={() => { cancelEdit(); document.getElementById("project-form")?.scrollIntoView({ behavior: "smooth" }); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4772]"><Plus size={18} /> Add project</button>
      </div>

      {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><CircleAlert size={18} className="mt-0.5 shrink-0" />{error}</div>}
      {notice && <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}

      <section id="project-form" className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div><p className="text-xs font-bold tracking-wider text-[#23834b]">{editingId ? "UPDATE DETAILS" : "GET STARTED"}</p><h2 className="mt-2 text-lg font-bold text-[#142d4e]">{editingId ? "Edit project" : "Add a project"}</h2><p className="mt-1 text-xs text-gray-400">Project information and tracking status</p></div>
          {editingId && <button type="button" onClick={cancelEdit} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"><X size={16} /> Cancel</button>}
        </div>
        <form onSubmit={saveProject} className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-gray-600">Project name *<input required maxLength={160} value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} placeholder="Enter project name" className={fieldClass} /></label>
          <label className="text-xs font-semibold text-gray-600">Location<input maxLength={160} value={draft.location} onChange={(event) => updateDraft("location", event.target.value)} placeholder="City or site location" className={fieldClass} /></label>
          <label className="text-xs font-semibold text-gray-600">Category<input maxLength={100} value={draft.category} onChange={(event) => updateDraft("category", event.target.value)} placeholder="e.g. Civil Construction" className={fieldClass} /></label>
          <div className="text-xs font-semibold text-gray-600 sm:col-span-2">
            <span>Project image {!editingId && "*"}</span>
            <div className="mt-2 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-gray-300 bg-[#fafbfc] p-4">
              {imagePreview || (editingId && projects.find((project) => project.id === editingId)?.image_urls?.[0]) ? <img src={imagePreview || projects.find((project) => project.id === editingId)?.image_urls?.[0] || ""} alt="Selected project cover preview" className="h-24 w-32 rounded-lg object-cover" /> : <div className="flex h-24 w-32 items-center justify-center rounded-lg bg-[#eaf5f0] text-[#23834b]"><ImagePlus size={28} /></div>}
              <div><button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#142d4e] transition hover:border-[#23834b] hover:text-[#23834b]"><ImagePlus size={17} />{editingId ? "Choose a new cover" : "Choose image"}</button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} className="hidden" /><p className="mt-2 text-xs font-normal text-gray-400">JPG, PNG or WebP · up to 10 MB. Company watermark is added automatically.</p></div>
            </div>
          </div>
          <label className="text-xs font-semibold text-gray-600 sm:col-span-2">Description<textarea rows={3} maxLength={4000} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} placeholder="Add a short project description" className={fieldClass} /></label>
          <label className="text-xs font-semibold text-gray-600">Status<select value={draft.status} onChange={(event) => updateDraft("status", event.target.value as Status)} className={fieldClass}><option value="pending">Pending</option><option value="active">Active</option><option value="completed">Completed</option></select></label>
          <label className="text-xs font-semibold text-gray-600">Progress: {draft.progress}%<input type="range" min="0" max="100" value={draft.progress} onChange={(event) => updateDraft("progress", Number(event.target.value))} className="mt-4 block w-full accent-[#23834b]" /></label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4772] disabled:opacity-60">{saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Save size={17} /> : <Plus size={18} />}{saving ? "Saving..." : editingId ? "Save changes" : "Create project"}</button>
            {editingId && <button type="button" onClick={cancelEdit} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>}
          </div>
        </form>
      </section>

      {loading ? <div className="flex justify-center rounded-2xl border border-gray-100 bg-white py-20"><Loader2 className="animate-spin text-[#23834b]" /></div> : projects.length === 0 ? <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white text-center"><div className="rounded-2xl bg-[#eaf5f0] p-4 text-[#23834b]"><BriefcaseBusiness size={26} /></div><p className="mt-4 text-sm font-semibold text-[#142d4e]">No projects yet</p><p className="mt-2 text-xs text-gray-400">Create your first project using the form above.</p></div> : <div className="grid gap-5 xl:grid-cols-2">
        {projects.map((project) => (
          <article key={project.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md">
            {project.image_urls?.[0] ? <img src={project.image_urls[0]} alt={project.title} className="h-48 w-full object-cover" /> : <div className="flex h-28 items-center justify-center bg-[#f3f6f9] text-[#23834b]"><FolderKanban size={30} /></div>}
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="rounded-full bg-[#eaf5f0] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#23834b]">{project.category || "Project"}</span><h3 className="mt-3 text-lg font-bold text-[#142d4e]">{project.title}</h3>{project.location && <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500"><MapPin size={14} />{project.location}</p>}</div><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyle[project.status]}`}>{project.status}</span></div>
              {project.description && <p className="mt-4 line-clamp-2 text-sm leading-6 text-gray-500">{project.description}</p>}
              <div className="mt-5"><div className="mb-2 flex justify-between text-xs font-semibold text-gray-500"><span>Progress</span><span>{project.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#00c982] transition-all" style={{ width: `${project.progress}%` }} /></div></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="text-xs font-semibold text-gray-600">Status<select value={project.status} onChange={(event) => void saveTracking(project, event.target.value as Status, project.progress)} className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-[#182433] outline-none focus:border-[#23834b]"><option value="pending">Pending</option><option value="active">Active</option><option value="completed">Completed</option></select></label>
                <label className="text-xs font-semibold text-gray-600">Progress: {project.progress}%<input type="range" min="0" max="100" value={project.progress} onChange={(event) => { const progress = Number(event.target.value); setProjects((current) => current.map((item) => item.id === project.id ? { ...item, progress } : item)); }} onMouseUp={(event) => void saveTracking(project, project.status, Number(event.currentTarget.value))} onTouchEnd={(event) => void saveTracking(project, project.status, Number(event.currentTarget.value))} className="mt-3 block w-full accent-[#23834b]" /></label>
                {busyId === project.id && <Loader2 size={16} className="animate-spin text-[#23834b]" />}
              </div>
              <div className="mt-5 flex gap-3 border-t border-gray-100 pt-4"><button type="button" onClick={() => editProject(project)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4772]"><Pencil size={15} /> Edit</button><button type="button" onClick={() => void deleteProject(project)} disabled={busyId === project.id} aria-label={`Delete ${project.title}`} className="inline-flex items-center justify-center rounded-xl border border-red-200 px-4 py-2.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50"><Trash2 size={16} /> <span className="ml-2 text-sm font-semibold">Delete</span></button></div>
            </div>
          </article>
        ))}
      </div>}
    </>
  );
}
