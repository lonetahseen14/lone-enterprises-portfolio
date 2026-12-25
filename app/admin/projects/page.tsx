
  "use client";

  import { useEffect, useRef, useState } from "react";
  import Link from "next/link";
  import { useRouter } from "next/navigation";
  import {
    ArrowLeft,
    ImagePlus,
    Pencil,
    Trash2,
    X,
    FolderOpen,
    Loader2,
    Plus,
    MapPin,
  } from "lucide-react";
  import { supabase } from "@/lib/supabase";

  type Project = {
    id: string;
    title: string;
    description: string | null;
    location: string | null;
    category: string | null;
    image_urls: string[] | null;
    original_paths: (string | null)[] | null;
    created_at: string;
  };

  type ExistingImage = {
    url: string;
    originalPath: string | null;
  };

  type UploadedImages = {
    urls: string[];
    originalPaths: string[];
  };

  const PUBLIC_BUCKET = "Projects Images";
  const PRIVATE_BUCKET = "Project Originals";

  function getExtension(filename: string) {
    const extension = filename.split(".").pop()?.toLowerCase();
    return extension && /^[a-z0-9]+$/.test(extension) ? extension : "jpg";
  }

  async function createWatermarkedImage(file: File): Promise<Blob> {
    const sourceBitmap = await createImageBitmap(file);

    const logo = new Image();
    logo.src = "/logo.png";

    await new Promise<void>((resolve, reject) => {
      logo.onload = () => resolve();
      logo.onerror = () => reject(new Error("Could not load LONE ENTERPRISES logo."));
    });

    const canvas = document.createElement("canvas");
    canvas.width = sourceBitmap.width;
    canvas.height = sourceBitmap.height;

    const context = canvas.getContext("2d");

    if (!context) {
      sourceBitmap.close();
      throw new Error("Could not process this image.");
    }

    context.drawImage(sourceBitmap, 0, 0);

    const watermarkWidth = canvas.width * 0.12;
    const watermarkHeight =
      watermarkWidth * (logo.naturalHeight / logo.naturalWidth);

    const padding = Math.max(8, Math.round(canvas.width * 0.015));

    context.save();
    context.globalAlpha = 0.75;
    context.drawImage(
      logo,
      canvas.width - watermarkWidth - padding,
      canvas.height - watermarkHeight - padding,
      watermarkWidth,
      watermarkHeight
    );
    context.restore();

    sourceBitmap.close();

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not create watermarked image."));
        },
        "image/jpeg",
        0.92
      );
    });
  }

  export default function AdminProjectsPage() {
    const router = useRouter();
    const fileInput = useRef<HTMLInputElement>(null);

    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingId, setEditingId] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [location, setLocation] = useState("");
    const [category, setCategory] = useState("Civil Construction");
    const [files, setFiles] = useState<File[]>([]);
    const [existingImages, setExistingImages] = useState<ExistingImage[]>([]);

    useEffect(() => {
      async function initialize() {
        try {
          const { data, error } = await supabase.auth.getUser();

          if (error || !data.user) {
            router.replace("/admin/login");
            return;
          }

          const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;

          if (!adminUid || data.user.id !== adminUid) {
            await supabase.auth.signOut();
            router.replace("/admin/login");
            return;
          }

          await fetchProjects();
        } catch (initializationError) {
          setError(
            initializationError instanceof Error
              ? initializationError.message
              : "Could not initialize project management."
          );
          setLoading(false);
        }
      }

      initialize();
    }, [router]);

    async function fetchProjects() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[PROJECT FETCH ERROR]", error);
        setError(error.message);
      } else {
        setProjects((data ?? []) as Project[]);
      }

      setLoading(false);
    }

    function resetForm() {
      setEditingId(null);
      setTitle("");
      setDescription("");
      setLocation("");
      setCategory("Construction");
      setFiles([]);
      setExistingImages([]);

      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }

    function startEditing(project: Project) {
      const urls = project.image_urls ?? [];
      const paths = project.original_paths ?? [];

      setEditingId(project.id);
      setTitle(project.title);
      setDescription(project.description ?? "");
      setLocation(project.location ?? "");
      setCategory(project.category ?? "Construction");

      setExistingImages(
        urls.map((url, index) => ({
          url,
          originalPath: paths[index] ?? null,
        }))
      );

      setFiles([]);
      setError("");
      setSuccess("");

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function getStoragePath(url: string) {
      const marker = `/storage/v1/object/public/${PUBLIC_BUCKET}/`;
      const index = url.indexOf(marker);

      return index === -1
        ? null
        : decodeURIComponent(url.slice(index + marker.length));
    }

    async function removeUploadedFiles(
      publicPaths: string[],
      originalPaths: string[]
    ) {
      if (publicPaths.length > 0) {
        await supabase.storage.from(PUBLIC_BUCKET).remove(publicPaths);
      }

      if (originalPaths.length > 0) {
        await supabase.storage.from(PRIVATE_BUCKET).remove(originalPaths);
      }
    }

    async function uploadImages(): Promise<UploadedImages> {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;
      const loggedInUid = authData.user?.id;

      if (authError || !loggedInUid) {
        throw new Error("You are not logged in. Please log in again.");
      }

      if (!adminUid || loggedInUid !== adminUid) {
        throw new Error("Admin UID mismatch. Check your Supabase account.");
      }

      const uploadedUrls: string[] = [];
      const uploadedOriginalPaths: string[] = [];
      const uploadedPublicPaths: string[] = [];

      try {
        for (const file of files) {
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            throw new Error(`${file.name}: Only JPG, PNG and WebP are allowed.`);
          }

          if (file.size > 10 * 1024 * 1024) {
            throw new Error(`${file.name}: Image must be 10 MB or smaller.`);
          }

          const id = crypto.randomUUID();
          const extension = getExtension(file.name);
          const originalPath = `${id}.${extension}`;
          const publicPath = `${id}-watermarked.jpg`;

          // Save the untouched original in the private bucket.
          const { error: originalError } = await supabase.storage
            .from(PRIVATE_BUCKET)
            .upload(originalPath, file, {
              cacheControl: "3600",
              upsert: false,
            });

          if (originalError) {
            throw new Error(`Original backup failed: ${originalError.message}`);
          }

          uploadedOriginalPaths.push(originalPath);

          // Generate a separate watermarked copy.
          const watermarkedBlob = await createWatermarkedImage(file);

          const watermarkedFile = new File(
            [watermarkedBlob],
            publicPath,
            { type: "image/jpeg" }
          );

          // Upload only the watermarked copy to the public bucket.
          const { error: publicError } = await supabase.storage
            .from(PUBLIC_BUCKET)
            .upload(publicPath, watermarkedFile, {
              cacheControl: "3600",
              upsert: false,
              contentType: "image/jpeg",
            });

          if (publicError) {
            throw new Error(`Watermarked upload failed: ${publicError.message}`);
          }

          uploadedPublicPaths.push(publicPath);

          const { data } = supabase.storage
            .from(PUBLIC_BUCKET)
            .getPublicUrl(publicPath);

          uploadedUrls.push(data.publicUrl);
        }

        return {
          urls: uploadedUrls,
          originalPaths: uploadedOriginalPaths,
        };
      } catch (err) {
        await removeUploadedFiles(
          uploadedPublicPaths,
          uploadedOriginalPaths
        );

        throw err;
      }
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();

      if (!title.trim()) {
        setError("Please enter a project title.");
        return;
      }

      if (existingImages.length === 0 && files.length === 0) {
        setError("Please upload at least one project photo.");
        return;
      }

      setSaving(true);
      setError("");
      setSuccess("");

      let uploaded: UploadedImages = {
        urls: [],
        originalPaths: [],
      };

      try {
        uploaded = await uploadImages();

        const imageUrls = [
          ...existingImages.map((image) => image.url),
          ...uploaded.urls,
        ];

        const originalPaths = [
          ...existingImages.map((image) => image.originalPath),
          ...uploaded.originalPaths,
        ];

        const projectData = {
          title: title.trim(),
          description: description.trim(),
          location: location.trim(),
          category,
          image_urls: imageUrls,
          original_paths: originalPaths,
        };

        if (editingId) {
          const { error: updateError } = await supabase
            .from("projects")
            .update(projectData)
            .eq("id", editingId);

          if (updateError) throw updateError;

          const oldProject = projects.find(
            (project) => project.id === editingId
          );

          const keptUrls = new Set(imageUrls);

          const removedPublicPaths = (oldProject?.image_urls ?? [])
            .filter((url) => !keptUrls.has(url))
            .map(getStoragePath)
            .filter((path): path is string => Boolean(path));

          const keptOriginalPaths = new Set(
            originalPaths.filter(
              (path): path is string => Boolean(path)
            )
          );

          const removedOriginalPaths = (
            oldProject?.original_paths ?? []
          ).filter(
            (path): path is string =>
              path !== null && !keptOriginalPaths.has(path)
          );

          await removeUploadedFiles(
            removedPublicPaths,
            removedOriginalPaths
          );

          setSuccess("Project updated successfully.");
        } else {
          const { error: insertError } = await supabase
            .from("projects")
            .insert([projectData]);

          if (insertError) throw insertError;

          setSuccess("New project added successfully.");
        }

        resetForm();
        await fetchProjects();
      } catch (err) {
        console.error("[SAVE ERROR]", err);

        await removeUploadedFiles(
          uploaded.urls
            .map(getStoragePath)
            .filter((path): path is string => Boolean(path)),
          uploaded.originalPaths
        );

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setSaving(false);
      }
    }

    async function deleteProject(project: Project) {
      const confirmed = window.confirm(
        `Delete "${project.title}" permanently?`
      );

      if (!confirmed) return;

      setError("");
      setSuccess("");

      const { error: deleteError } = await supabase
        .from("projects")
        .delete()
        .eq("id", project.id);

      if (deleteError) {
        setError(deleteError.message);
        return;
      }

      const publicPaths = (project.image_urls ?? [])
        .map(getStoragePath)
        .filter((path): path is string => Boolean(path));

      const originalPaths = (project.original_paths ?? [])
        .filter((path): path is string => Boolean(path));

      await removeUploadedFiles(publicPaths, originalPaths);

      if (editingId === project.id) resetForm();

      setProjects((current) =>
        current.filter((item) => item.id !== project.id)
      );

      setSuccess("Project deleted.");
    }

    return (
      <main className="min-h-screen bg-[#f3f6f9] text-[#182433]">
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
            <Link href="/admin" className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="LONE ENTERPRISES"
                className="h-11 w-11 object-contain"
              />
              <div>
                <p className="font-bold tracking-wide text-[#142d4e]">
                  LONE ENTERPRISES
                </p>
                <p className="text-xs text-gray-500">Project Management</p>
              </div>
            </Link>

            <Link
              href="/owner/projects"
              className="flex items-center gap-2 text-sm font-semibold text-[#142d4e] hover:text-[#23834b]"
            >
              <ArrowLeft size={17} />
              Dashboard
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-5 py-10">
          <div className="mb-8">
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-[#23834b]">
              Admin Panel
            </p>
            <h1 className="text-3xl font-bold text-[#142d4e]">
              Project Manager
            </h1>
            <p className="mt-2 text-gray-600">
              Add, update and manage your construction projects.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#142d4e]">
                  {editingId ? "Edit Project" : "Add New Project"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter project details and upload photos.
                </p>
              </div>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  <X size={16} />
                  Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Project Title *
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Manshater Construction Project"
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#23834b]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Location
                  </label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Kupwara, Kashmir"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#23834b]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#23834b]"
                >
                  <option value="Civil Construction">Civil Construction</option>
                  <option value="Supply & Material Supply">Supply & Material Supply</option>
                  <option value="Pipe Work">Pipe Work</option>
                  <option value="Plumbing Work">Plumbing Work</option>
                  <option value="Building Construction">Building Construction</option>
                  <option value="Renovation & Repair">Renovation & Repair</option>
                  <option value="Government Projects">Government Projects</option>
                  <option value="Army Works">Army Works</option>
                  <option value="Maintenance Work">Maintenance Work</option>
                  <option value="Electrical Work">Electrical Work</option>
                  <option value="Structural Construction">Structural Construction</option>
                  <option value="RCC Construction">RCC Construction</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Project Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="Describe the project..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#23834b]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Project Photos *
                </label>

                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 px-5 py-8 text-center transition hover:border-[#23834b] hover:bg-green-50"
                >
                  <ImagePlus size={30} className="mb-2 text-[#23834b]" />
                  <span className="font-semibold text-[#142d4e]">
                    Select project photos
                  </span>
                  <span className="mt-1 text-xs text-gray-500">
                    Multiple JPG, PNG or WebP images (max 10 MB each)
                  </span>
                </button>

                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    setFiles(Array.from(e.target.files ?? []));
                  }}
                />

                {(existingImages.length > 0 || files.length > 0) && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {existingImages.map((image) => (
                      <div key={image.url} className="relative">
                        <img
                          src={image.url}
                          alt="Existing project"
                          className="h-32 w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExistingImages((current) =>
                              current.filter((item) => item.url !== image.url)
                            )
                          }
                          className="absolute right-2 top-2 rounded-full bg-red-600 p-1.5 text-white"
                          aria-label="Remove image"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}

                    {files.map((file, index) => (
                      <div key={`${file.name}-${index}`} className="relative">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="h-32 w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFiles((current) =>
                              current.filter((_, i) => i !== index)
                            )
                          }
                          className="absolute right-2 top-2 rounded-full bg-red-600 p-1.5 text-white"
                          aria-label="Remove selected image"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-2 text-xs text-gray-500">
                  New photos automatically receive the LONE ENTERPRISES logo watermark.
                  Original files are saved privately.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#142d4e] px-6 py-3 font-semibold text-white transition hover:bg-[#1d4772] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Processing and Saving...
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    {editingId ? "Update Project" : "Add Project"}
                  </>
                )}
              </button>
            </form>
          </section>

          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#142d4e]">
                  All Projects
                </h2>
                <p className="text-sm text-gray-500">
                  {projects.length} projects in your database
                </p>
              </div>
              <FolderOpen className="text-[#23834b]" size={25} />
            </div>

            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="animate-spin text-[#23834b]" size={30} />
              </div>
            ) : projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
                <FolderOpen className="mx-auto mb-3 text-gray-400" size={35} />
                <p className="font-semibold text-gray-600">
                  No projects added yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => (
                  <article
                    key={project.id}
                    className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                  >
                    {project.image_urls?.[0] ? (
                      <img
                        src={project.image_urls[0]}
                        alt={project.title}
                        className="h-48 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-48 items-center justify-center bg-gray-100 text-gray-400">
                        <ImagePlus size={35} />
                      </div>
                    )}

                    <div className="p-5">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-[#23834b]">
                        {project.category || "Project"}
                      </span>

                      <h3 className="mt-3 text-lg font-bold text-[#142d4e]">
                        {project.title}
                      </h3>

                      {project.location && (
                        <p className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                          <MapPin size={15} />
                          {project.location}
                        </p>
                      )}

                      <p className="mt-2 text-sm text-gray-500">
                        {project.image_urls?.length ?? 0} photos
                      </p>

                      <div className="mt-5 flex gap-3">
                        <button
                          type="button"
                          onClick={() => startEditing(project)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#142d4e] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4772]"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteProject(project)}
                          className="flex items-center justify-center rounded-lg border border-red-200 px-4 py-2.5 text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    );
  }
