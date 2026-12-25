import Link from "next/link";
import {
  FolderKanban,
  Activity,
  CheckCircle2,
  Clock3,
  Wallet,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  CircleAlert,
  ArrowUpRight,
  Plus,
  ShieldCheck,
} from "lucide-react";

const stats = [
  {
    label: "Total Projects",
    value: "—",
    note: "All business projects",
    icon: FolderKanban,
  },
  {
    label: "Active Projects",
    value: "—",
    note: "Currently in progress",
    icon: Activity,
  },
  {
    label: "Completed Projects",
    value: "—",
    note: "Successfully completed",
    icon: CheckCircle2,
  },
  {
    label: "Pending Projects",
    value: "—",
    note: "Awaiting completion",
    icon: Clock3,
  },
];

export default function DashboardPage() {
  return (
    <>
      {/* WELCOME BANNER */}
      <div className="relative mb-8 overflow-hidden rounded-2xl bg-[#102744] p-6 text-white shadow-lg sm:p-9">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -right-5 -top-12 h-48 w-48 rounded-full border border-white/10" />
        <div className="absolute -bottom-24 right-36 h-48 w-48 rounded-full bg-[#00c982]/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-300/20 bg-green-300/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-green-200">
              <span className="h-2 w-2 rounded-full bg-[#00d084]" />
              PRIVATE OWNER DASHBOARD
            </div>

            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Your Business.{" "}
              <span className="text-[#00d084]">Your Control.</span>
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-white/65">
              Manage your projects, partners and business operations
              from one dedicated place.
            </p>
          </div>

          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1">
            <img src="/logo.png" alt="LONE ENTERPRISES logo" className="h-full w-full object-contain" />
          </div>
        </div>
      </div>

      {/* PAGE HEADING */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-[#23834b]">
            BUSINESS OVERVIEW
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-[#142d4e]">
            Overview at a glance
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Monitor your business performance and activities.
          </p>
        </div>

        <Link
          href="/dashboard/projects"
          className="flex items-center justify-center gap-2 rounded-xl bg-[#142d4e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4772]"
        >
          <Plus size={18} />
          Quick Action
        </Link>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-500">
                  {stat.label}
                </p>
                <div className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]">
                  <Icon size={21} />
                </div>
              </div>

              <h3 className="mt-5 text-3xl font-extrabold text-[#142d4e]">
                {stat.value}
              </h3>

              <p className="mt-2 text-xs text-gray-400">{stat.note}</p>
            </div>
          );
        })}
      </div>

      {/* FINANCE AND ACTIVITY */}
      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#23834b]">
                BUSINESS FINANCE
              </p>
              <h3 className="mt-2 text-lg font-bold text-[#142d4e]">
                Financial Overview
              </h3>
              <p className="mt-1 text-xs text-gray-400">
                Revenue and expenses summary
              </p>
            </div>

            <div className="rounded-xl bg-[#eaf5f0] p-3 text-[#23834b]">
              <Wallet size={21} />
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="rounded-lg bg-green-50 p-2 text-green-600">
                  <TrendingUp size={17} />
                </div>
                Total Revenue
              </div>

              <div className="mt-4 flex items-center gap-1 text-2xl font-extrabold text-[#142d4e]">
                <IndianRupee size={21} />
                <span>—</span>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                Awaiting financial data
              </p>
            </div>

            <div className="rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="rounded-lg bg-red-50 p-2 text-red-500">
                  <TrendingDown size={17} />
                </div>
                Total Expenses
              </div>

              <div className="mt-4 flex items-center gap-1 text-2xl font-extrabold text-[#142d4e]">
                <IndianRupee size={21} />
                <span>—</span>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                Awaiting financial data
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#f3f6f9] p-4">
            <CircleAlert size={19} className="shrink-0 text-[#1d4772]" />
            <p className="text-xs leading-5 text-gray-500">
              Financial figures will appear after secure database integration.
            </p>
          </div>
        </div>

        {/* RECENT ACTIVITIES */}
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#23834b]">
              BUSINESS UPDATES
            </p>
            <h3 className="mt-2 text-lg font-bold text-[#142d4e]">
              Recent Activities
            </h3>
            <p className="mt-1 text-xs text-gray-400">
              Latest business updates
            </p>
          </div>

          <div className="flex min-h-64 flex-col items-center justify-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf5f0] text-[#23834b]">
              <Clock3 size={25} />
            </div>

            <p className="mt-4 text-sm font-semibold text-[#142d4e]">
              No activities yet
            </p>

            <p className="mt-2 max-w-xs text-xs leading-5 text-gray-400">
              Your latest project updates and business activities will appear here.
            </p>
          </div>
        </div>
      </div>

      {/* PROJECT MANAGEMENT */}
      <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#23834b]">
              PROJECT TRACKING
            </p>
            <h3 className="mt-2 text-lg font-bold text-[#142d4e]">
              Project Management
            </h3>
            <p className="mt-1 text-xs text-gray-400">
              Monitor your business projects
            </p>
          </div>

          <Link
            href="/dashboard/projects"
            className="flex items-center gap-2 text-sm font-semibold text-[#23834b] transition hover:text-[#142d4e]"
          >
            View Projects
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="mt-6 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-[#fafbfc] text-center">
          <FolderKanban size={27} className="text-gray-300" />
          <p className="mt-3 text-sm font-semibold text-[#142d4e]">
            Project data not connected
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Your project information will appear here.
          </p>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-gray-200 pt-6 text-center sm:flex-row sm:text-left">
        <p className="text-xs text-gray-400">
          © 2026 LONE ENTERPRISES. All rights reserved.
        </p>

        <div className="flex items-center gap-2 text-xs font-medium text-[#23834b]">
          <ShieldCheck size={15} />
          Secure Owner Management
        </div>
      </footer>
    </>
  );
}
