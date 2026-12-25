"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const navigation = [
  { href: "/owner", label: "Dashboard", icon: LayoutDashboard },
  { href: "/owner/projects", label: "Projects", icon: BriefcaseBusiness },
  { href: "/owner/clients", label: "Clients", icon: Building2 },
  { href: "/owner/finance", label: "Finance", icon: CircleDollarSign },
  { href: "/owner/notifications", label: "Notifications", icon: Bell },
];

export default function OwnerAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkOwner() {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        const ownerUid = process.env.NEXT_PUBLIC_ADMIN_UID;

        if (error || !user) {
          router.replace("/admin/login?next=/owner");
          return;
        }

        if (!ownerUid || user.id !== ownerUid) {
          await supabase.auth.signOut();
          router.replace("/admin/login?next=/owner");
          return;
        }

        if (active) {
          setEmail(user.email ?? "Owner");
          setChecking(false);
        }
      } catch (error) {
        if (active) {
          setAuthError(error instanceof Error ? error.message : "Could not verify owner access.");
          setChecking(false);
        }
      }
    }

    checkOwner();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const ownerUid = process.env.NEXT_PUBLIC_ADMIN_UID;
      if (!session || session.user.id !== ownerUid) router.replace("/admin/login?next=/owner");
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  if (checking) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-600">Checking secure owner access…</main>;
  }

  if (authError) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5 text-center text-red-700">{authError}</main>;
  }

  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-800">
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#142d4e] text-white transition-transform lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <Link href="/owner" className="min-w-0" onClick={() => setMenuOpen(false)}>
            <span className="block truncate text-base font-bold tracking-wide">LONE ENTERPRISES</span>
            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-green-300">Owner workspace</span>
          </Link>
          <button className="rounded p-2 text-white/80 hover:bg-white/10 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {navigation.map(({ href, label, icon: Icon }) => {
            const selected = href === "/owner" ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} onClick={() => setMenuOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${selected ? "bg-white text-[#142d4e]" : "text-white/80 hover:bg-white/10 hover:text-white"}`}>
                <Icon size={18} />{label}{selected && <ChevronRight size={16} className="ml-auto" />}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="truncate px-2 text-xs text-white/65">{email}</p>
          <button onClick={logout} className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-white/85 hover:bg-white/10"><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      {menuOpen && <button className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
          <button onClick={() => setMenuOpen(true)} className="rounded-lg p-2 text-[#142d4e] hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu size={21} /></button>
          <p className="hidden text-sm font-semibold text-slate-500 lg:block">One business. One owner. Complete control.</p>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden max-w-56 truncate text-sm text-slate-600 sm:block">{email}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-800">{email.slice(0, 1).toUpperCase()}</span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-7 sm:py-9">{children}</main>
      </div>
    </div>
  );
}
