export type ProjectStatus = "pending" | "active" | "completed";

export type OwnerProject = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  category: string | null;
  client_id: string | null;
  image_urls: string[] | null;
  status: ProjectStatus;
  progress: number;
  updated_at: string;
  created_at: string;
};

export type OwnerClient = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
};

export type FinancialRecord = {
  id: string;
  kind: "income" | "expense";
  title: string;
  amount: number;
  status: "pending" | "paid";
  category: string | null;
  project_id: string | null;
  client_id: string | null;
  due_date: string | null;
  notes: string | null;
  created_at: string;
};

export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);

export const readableDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
