"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, ArrowRight, Bell, BriefcaseBusiness, Building2, CheckCircle2, CircleDollarSign, Clock3, FolderKanban, Loader2, Trash2, TrendingUp } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { FinancialRecord, money, readableDate } from "@/lib/owner";

type ActivityRow = { id: string; title: string; details: string | null; created_at: string };
type DashboardData = {
  totalProjects: number; activeProjects: number; completedProjects: number; pendingProjects: number;
  totalClients: number; paidIncome: number; pendingIncome: number; expenses: number;
  activities: ActivityRow[]; reminders: number; inquiries: number;
};

const emptyData: DashboardData = {
  totalProjects: 0, activeProjects: 0, completedProjects: 0, pendingProjects: 0,
  totalClients: 0, paidIncome: 0, pendingIncome: 0, expenses: 0,
  activities: [], reminders: 0, inquiries: 0,
};

const cardStyles = ["bg-blue-50 text-blue-700", "bg-green-50 text-green-700", "bg-emerald-50 text-emerald-700", "bg-amber-50 text-amber-700", "bg-violet-50 text-violet-700", "bg-sky-50 text-sky-700"];

export default function OwnerDashboardPage() {
  const [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyActivityId, setBusyActivityId] = useState("");

  useEffect(() => {
    async function load() {
      const [projectsResult, clientsResult, financesResult, activitiesResult, remindersResult, inquiriesResult] = await Promise.all([
        supabase.from("projects").select("id,status"),
        supabase.from("clients").select("id", { count: "exact", head: true }),
        supabase.from("financial_records").select("kind,amount,status"),
        supabase.from("owner_activities").select("id,title,details,created_at").order("created_at", { ascending: false }).limit(8),
        supabase.from("owner_reminders").select("id", { count: "exact", head: true }).eq("is_done", false).lte("due_at", new Date(Date.now() + 7 * 86400000).toISOString()),
        supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
      ]);

      const firstError = projectsResult.error || clientsResult.error || financesResult.error || activitiesResult.error || remindersResult.error || inquiriesResult.error;
      if (firstError) {
        setError(firstError.message);
        setLoading(false);
        return;
      }

      const projects = projectsResult.data ?? [];
      const finance = (financesResult.data ?? []) as Pick<FinancialRecord, "kind" | "amount" | "status">[];
      setData({
        totalProjects: projects.length,
        activeProjects: projects.filter((project) => project.status === "active").length,
        completedProjects: projects.filter((project) => project.status === "completed").length,
        pendingProjects: projects.filter((project) => project.status === "pending").length,
        totalClients: clientsResult.count ?? 0,
        paidIncome: finance.filter((record) => record.kind === "income" && record.status === "paid").reduce((sum, record) => sum + Number(record.amount), 0),
        pendingIncome: finance.filter((record) => record.kind === "income" && record.status === "pending").reduce((sum, record) => sum + Number(record.amount), 0),
        expenses: finance.filter((record) => record.kind === "expense").reduce((sum, record) => sum + Number(record.amount), 0),
        activities: (activitiesResult.data ?? []) as ActivityRow[],
        reminders: remindersResult.count ?? 0,
        inquiries: inquiriesResult.count ?? 0,
      });
      setLoading(false);
    }

    load().catch((loadError) => {
      setError(loadError instanceof Error ? loadError.message : "Dashboard data could not be loaded.");
      setLoading(false);
    });
  }, []);

  async function deleteActivity(item: ActivityRow) {
    if (!window.confirm(`Delete project update “${item.title}”?`)) return;
    setBusyActivityId(item.id);
    setError("");
    const { data: deletedActivity, error: deleteError } = await supabase.from("owner_activities").delete().eq("id", item.id).select("id").maybeSingle();
    if (deleteError) setError(deleteError.message);
    else if (!deletedActivity) setError("The update was not deleted. Apply supabase/migrations/20261225000000_enable_owner_activity_deletion.sql in Supabase first.");
    else setData((current) => ({ ...current, activities: current.activities.filter((activity) => activity.id !== item.id) }));
    setBusyActivityId("");
  }

  const stats = [
    { label: "Total Projects", value: data.totalProjects, icon: FolderKanban },
    { label: "Active Projects", value: data.activeProjects, icon: BriefcaseBusiness },
    { label: "Completed Projects", value: data.completedProjects, icon: CheckCircle2 },
    { label: "Pending Projects", value: data.pendingProjects, icon: Clock3 },
    { label: "Total Clients", value: data.totalClients, icon: Building2 },
    { label: "New Inquiries", value: data.inquiries, icon: Bell },
  ];

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-green-700">OWNER DASHBOARD</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#142d4e]">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">Your business overview, projects and finances in one place.</p>
        </div>
        <Link href="/admin/projects" className="inline-flex items-center gap-2 rounded-lg bg-[#142d4e] px-4 py-3 text-sm font-semibold text-white hover:bg-green-700"><BriefcaseBusiness size={17} /> Add a project</Link>
      </div>

      {error && <div role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Owner app database setup is needed.</strong><p className="mt-1">Apply the owner app migrations in the Supabase SQL Editor. Details: {error}</p></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }, index) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><span className={`rounded-lg p-2.5 ${cardStyles[index]}`}><Icon size={19} /></span></div>
            <p className="mt-4 text-3xl font-bold text-[#142d4e]">{loading ? <Loader2 className="animate-spin" size={25} /> : value}</p>
          </article>
        ))}
      </div>

      <section className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-[#142d4e]">Profit &amp; Loss Overview</h2><p className="mt-1 text-sm text-slate-500">Based on the records you enter.</p></div><TrendingUp className="text-green-700" /></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <MoneySummary label="Total revenue received" amount={data.paidIncome} color="text-green-700" />
            <MoneySummary label="Pending payments" amount={data.pendingIncome} color="text-amber-700" />
            <MoneySummary label="Recorded expenses" amount={data.expenses} color="text-red-700" />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-4"><span className="text-sm font-semibold text-slate-600">Net recorded profit</span><span className={`text-xl font-bold ${data.paidIncome - data.expenses >= 0 ? "text-green-700" : "text-red-700"}`}>{money(data.paidIncome - data.expenses)}</span></div>
          <Link href="/owner/finance" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-[#142d4e]">Open finance <ArrowRight size={16} /></Link>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#142d4e]">Recent Activities</h2><p className="mt-1 text-sm text-slate-500">Latest project changes.</p></div><Activity className="text-green-700" /></div>
          {loading ? <div className="flex justify-center py-9"><Loader2 className="animate-spin text-green-700" /></div> : data.activities.length === 0 ? <p className="py-8 text-sm text-slate-500">New project activity will appear here.</p> : <ul className="mt-4 divide-y divide-slate-100">{data.activities.map((item) => <li key={item.id} className="flex items-start gap-3 py-3"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-green-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{item.title}</p><p className="truncate text-sm text-slate-500">{item.details}</p><p className="mt-1 text-xs text-slate-400">{readableDate(item.created_at)}</p></div><button onClick={() => deleteActivity(item)} disabled={busyActivityId === item.id} aria-label={`Delete project update: ${item.title}`} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-60">{busyActivityId === item.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button></li>)}</ul>}
        </div>
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-2">
        <Link href="/owner/notifications" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-green-400"><div><p className="font-bold text-[#142d4e]">Notifications &amp; reminders</p><p className="mt-1 text-sm text-slate-500">{data.inquiries} new inquiries · {data.reminders} reminders due soon</p></div><Bell className="text-green-700" /></Link>
        <Link href="/owner/clients" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-green-400"><div><p className="font-bold text-[#142d4e]">Client directory</p><p className="mt-1 text-sm text-slate-500">Manage client contact details and project history.</p></div><Building2 className="text-green-700" /></Link>
      </section>
    </>
  );
}

function MoneySummary({ label, amount, color }: { label: string; amount: number; color: string }) {
  return <div className="rounded-lg border border-slate-100 p-4"><div className="flex items-center gap-2 text-xs font-medium text-slate-500"><CircleDollarSign size={15} />{label}</div><p className={`mt-3 text-xl font-bold ${color}`}>{money(amount)}</p></div>;
}
