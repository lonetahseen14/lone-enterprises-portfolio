"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  LayoutDashboard,
  FolderKanban,
  Handshake,
  Wallet,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Projects", icon: FolderKanban, href: "/dashboard/projects" },
  { label: "Partners", icon: Handshake, href: "/dashboard/partners" },
  { label: "Finance", icon: Wallet, href: "/dashboard/finance" },
  { label: "Notifications", icon: Bell, href: "/dashboard/notifications" },
  { label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();

  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ownerName, setOwnerName] = useState("Owner Account");
  const [ownerEmail, setOwnerEmail] = useState("");

  useEffect(() => {
    let active = true;

    async function checkOwner() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      const user = data.session?.user;
      const adminUid = process.env.NEXT_PUBLIC_ADMIN_UID;

      if (error || !user || !adminUid || user.id !== adminUid) {
        await supabase.auth.signOut();
        router.replace("/");
        return;
      }

      setOwnerEmail(user.email ?? "");
      setOwnerName(String(user.user_metadata?.full_name ?? "Owner Account"));
      setAuthorized(true);
      setLoading(false);
    }

    checkOwner();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          event === "SIGNED_OUT" ||
          !session?.user ||
          session.user.id !== process.env.NEXT_PUBLIC_ADMIN_UID
        ) {
          router.replace("/");
        } else if (session?.user) {
          setOwnerEmail(session.user.email ?? "");
          setOwnerName(String(session.user.user_metadata?.full_name ?? "Owner Account"));
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading || !authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6f9]">
        <p className="text-sm font-semibold text-[#142d4e]">
          Verifying owner access...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6f9] text-[#182433]">
      {menuOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#102744] text-white transition-transform duration-300 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5">
              <img
                src="/logo.png"
                alt="LONE ENTERPRISES logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-wide">
                LONE ENTERPRISES
              </h1>
              <p className="mt-1 text-[10px] font-bold tracking-[0.3em] text-green-300">
                OWNER MANAGEMENT
              </p>
            </div>
          </div>

          <button
            onClick={() => setMenuOpen(false)}
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
            Business Management
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[#00c982] text-[#102744] shadow-lg shadow-black/10"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  {item.label}

                  {item.label === "Notifications" && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-green-400" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00c982] font-bold text-[#102744]">
                LE
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold">{ownerName}</p>
                <p className="mt-1 truncate text-[10px] text-white/50">
                  {ownerEmail}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="mt-4 flex w-full items-center gap-2 rounded-lg border border-white/15 px-3 py-2.5 text-xs font-semibold text-white/80 transition hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut size={15} />
              Sign Out
            </button>
          </div>

          <p className="mt-5 text-center text-[10px] text-white/30">
            ONE BUSINESS. ONE OWNER.
          </p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-200 bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="rounded-lg p-2 text-[#142d4e] hover:bg-gray-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={23} />
            </button>

            <div>
              <p className="text-xs text-gray-400">
                LONE ENTERPRISES / OWNER
              </p>
              <h2 className="mt-1 text-sm font-bold text-[#142d4e]">
                Business Dashboard
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              aria-label="Notifications"
              onClick={() => router.push("/dashboard/notifications")}
              className="relative rounded-xl border border-gray-200 p-2.5 text-[#142d4e] transition hover:bg-gray-50"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#00c982]" />
            </button>

            <div className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#102744] text-sm font-bold text-white sm:flex">
              LE
            </div>
          </div>
        </header>

        <section className="p-5 sm:p-8">{children}</section>
      </div>
    </main>
  );
}
