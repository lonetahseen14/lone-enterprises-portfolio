export type DashboardPagePath =
  | "/dashboard"
  | "/dashboard/projects"
  | "/dashboard/clients"
  | "/dashboard/finance"
  | "/dashboard/notifications";

export type AlertPreferences = {
  enabled: boolean;
  inquiries: boolean;
  projectUpdates: boolean;
  payments: boolean;
  reminders: boolean;
  defaultPage: DashboardPagePath;
};

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  enabled: true,
  inquiries: true,
  projectUpdates: true,
  payments: true,
  reminders: true,
  defaultPage: "/dashboard",
};

const STORAGE_KEY = "lone-owner-alert-preferences";

export function readAlertPreferences(): AlertPreferences {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return DEFAULT_ALERT_PREFERENCES;

    const parsed = JSON.parse(stored) as Partial<AlertPreferences>;

    const validPages: DashboardPagePath[] = [
      "/dashboard",
      "/dashboard/projects",
      "/dashboard/clients",
      "/dashboard/finance",
      "/dashboard/notifications",
    ];

    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
      inquiries: typeof parsed.inquiries === "boolean" ? parsed.inquiries : true,
      projectUpdates:
        typeof parsed.projectUpdates === "boolean"
          ? parsed.projectUpdates
          : true,
      payments: typeof parsed.payments === "boolean" ? parsed.payments : true,
      reminders: typeof parsed.reminders === "boolean" ? parsed.reminders : true,
      defaultPage: validPages.includes(
        parsed.defaultPage as DashboardPagePath
      )
        ? (parsed.defaultPage as DashboardPagePath)
        : "/dashboard",
    };
  } catch {
    return DEFAULT_ALERT_PREFERENCES;
  }
}

export function saveAlertPreferences(preferences: AlertPreferences) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}