
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  FolderKanban,
  Handshake,
  ImagePlus,
  LogOut,
  Plus,
  LayoutDashboard,
  Globe,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";

export default function AdminDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [projectCount, setProjectCount] = useState(0);

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const { data: { user }, error } =
          await supabase.auth.getUser();

        if (error || !user) {
          router.replace("/admin/login");
          return;
        }

        const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;

        if (!adminUid || user.id !== adminUid) {
          await supabase.auth.signOut();
          router.replace("/admin/login");
          return;
        }

        const { count, error: countError } = await supabase
          .from("projects")
          .select("*", { count: "exact", head: true });

        if (!active) return;

        setEmail(user.email ?? "");
        setProjectCount(countError ? 0 : count ?? 0);
        setLoading(false);
      } catch (loadError) {
        if (!active) return;
        setLogoutError(
          loadError instanceof Error ? loadError.message : "Could not load the admin dashboard."
        );
        setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    const { error } = await supabase.auth.signOut();

    if (error) {
      setLogoutError(error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f3f6f9] text-[#142d4e]">
        Loading dashboard...
      </main>
    );
  }

  if (logoutError) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f3f6f9] px-4 text-[#142d4e]">
        <p className="max-w-xl rounded-lg border border-amber-200 bg-white p-6 text-center text-sm text-amber-800">
          {logoutError}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6f9] text-[#182433]">

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">

          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="LONE ENTERPRISES Logo"
              width={52}
              height={52}
              className="object-contain"
            />

            <div>
              <h1 className="text-lg font-bold tracking-wide text-[#142d4e]">
                LONE ENTERPRISES
              </h1>
              <p className="text-xs tracking-wider text-slate-500">
                ADMINISTRATION PANEL
              </p>
            </div>
          </Link>

          <button
            onClick={() => {
              setLogoutError("");
              setShowLogoutModal(true);
            }}
            className="flex items-center gap-2 rounded-md bg-[#142d4e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Dashboard */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">

        <div className="mb-8">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#23834b]">
            <LayoutDashboard size={17} />
            Admin Dashboard
          </div>

          <h2 className="text-3xl font-bold text-[#142d4e]">
            Welcome Back
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Manage your business website and projects from one place.
          </p>

          <p className="mt-2 text-sm font-medium text-slate-600">
            Signed in as: {email}
          </p>
        </div>

        {/* Dashboard cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-[#1d4772]">
                <FolderKanban size={25} />
              </div>

              <p className="text-sm font-medium text-slate-500">Total Projects</p>

              <h3 className="mt-2 text-3xl font-bold text-[#142d4e]">
                {projectCount}
              </h3>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-green-50 text-[#23834b]">
                <ImagePlus size={25} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Project Management
              </p>

              <h3 className="mt-2 text-xl font-bold text-[#142d4e]">
                Manage Gallery
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Upload and organize project photographs.
              </p>
            </div>

            <Link
              href="/"
              target="_blank"
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-[#23834b]"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-[#1d4772]">
                <Globe size={25} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                Public Website
              </p>

              <h3 className="mt-2 text-xl font-bold text-[#142d4e]">
                View Website
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Open the live business website.
              </p>
            </Link>
          </div>

        {/* Quick Actions */}
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold text-[#142d4e]">Quick Actions</h3>
          <p className="mt-2 text-sm text-slate-500">
            Manage your website content.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => router.push("/owner")}
              className="flex items-center gap-2 rounded-md bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              <LayoutDashboard size={18} />
              Open Owner App
            </button>

            <button
              onClick={() => router.push("/admin/projects")}
              className="flex items-center gap-2 rounded-md bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
            >
              <Plus size={18} />
              Add New Project
            </button>

            <button
              onClick={() => router.push("/admin/projects")}
              className="flex items-center gap-2 rounded-md border border-[#142d4e] px-5 py-3 text-sm font-semibold text-[#142d4e] transition hover:bg-[#142d4e] hover:text-white"
            >
              <FolderKanban size={18} />
              Manage Projects
            </button>

            <button
              onClick={() => router.push("/admin/partners")}
              className="flex items-center gap-2 rounded-md border border-[#142d4e] px-5 py-3 text-sm font-semibold text-[#142d4e] transition hover:bg-[#142d4e] hover:text-white"
            >
              <Handshake size={18} />
              Manage Partners
            </button>
          </div>
        </div>

      </section>

      {/* Custom Logout Modal */}
      {showLogoutModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#142d4e]/50 px-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !loggingOut) {
              setShowLogoutModal(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl"
          >
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => setShowLogoutModal(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-[#142d4e] disabled:opacity-40"
              aria-label="Close logout dialog"
            >
              <X size={19} />
            </button>

            <div className="flex flex-col items-center text-center">

              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-[#142d4e]">
                <AlertTriangle size={30} />
              </div>

              <h2
                id="logout-title"
                className="text-2xl font-bold text-[#142d4e]"
              >
                Confirm Logout
              </h2>

              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">
                Are you sure you want to logout from your LONE ENTERPRISES
                admin account?
              </p>

              {logoutError && (
                <p className="mt-4 w-full rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {logoutError}
                </p>
              )}

              <div className="mt-7 grid w-full grid-cols-2 gap-3">

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setShowLogoutModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-[#142d4e] transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#142d4e] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4772] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loggingOut ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Logging out...
                    </>
                  ) : (
                    <>
                      <LogOut size={17} />
                      Yes, Logout
                    </>
                  )}
                </button>

              </div>

              <p className="mt-6 text-xs font-medium tracking-wider text-slate-400">
                LONE ENTERPRISES · ADMIN PANEL
              </p>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        © LONE ENTERPRISES. All rights reserved.
      </footer>
    </main>
  );
}
