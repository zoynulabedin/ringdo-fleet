import type { Label, NavItem } from "../portal";

export const fleetGroups = {
  operations: { en: "Operations", bn: "কার্যক্রম" },
  resources: { en: "Fleet management", bn: "ফ্লিট ব্যবস্থাপনা" },
  business: { en: "Business", bn: "ব্যবসা" },
  account: { en: "Workspace", bn: "ওয়ার্কস্পেস" },
};

function item(
  group: keyof typeof fleetGroups,
  id: string,
  en: string,
  bn: string,
  icon: string,
): NavItem {
  return { group, id, title: { en, bn }, icon };
}

export const fleetNav = [
  item("operations", "home", "Overview", "এক নজরে", "grid"),
  item("operations", "bookings", "Bookings", "বুকিং", "book"),
  item("operations", "dispatch", "Dispatch board", "ডিসপ্যাচ বোর্ড", "route"),
  item("operations", "schedule", "Schedule", "সময়সূচি", "calendar"),
  item("operations", "tracking", "Fleet map", "ফ্লিট ম্যাপ", "location"),
  item("resources", "vehicles", "Vehicles", "গাড়ি", "truck"),
  item("resources", "drivers", "Drivers & crew", "চালক ও কর্মী", "users"),
  item("resources", "maintenance", "Maintenance", "রক্ষণাবেক্ষণ", "tool"),
  item(
    "resources",
    "compliance",
    "Safety & compliance",
    "নিরাপত্তা ও সম্মতি",
    "shield",
  ),
  item(
    "resources",
    "onboarding",
    "Fleet registration",
    "ফ্লিট নিবন্ধন",
    "file",
  ),
  item("resources", "team", "Team & access", "দল ও অনুমতি", "lock"),
  item("business", "expenses", "Operating expenses", "পরিচালন ব্যয়", "drop"),
  item(
    "business",
    "settlements",
    "Revenue & settlements",
    "আয় ও নিষ্পত্তি",
    "wallet",
  ),
  item("business", "payroll", "Payroll", "পারিশ্রমিক", "briefcase"),
  item("business", "accounting", "Profitability", "লাভ ও ক্ষতি", "chart"),
  item("business", "reports", "Reports", "প্রতিবেদন", "file"),
  item(
    "business",
    "intelligence",
    "Fleet insights",
    "ফ্লিট বিশ্লেষণ",
    "sparkles",
  ),
  item("account", "notifications", "Notifications", "বিজ্ঞপ্তি", "bell"),
  item(
    "account",
    "support",
    "Help & support",
    "সাহায্য ও সহায়তা",
    "headphones",
  ),
  item(
    "account",
    "settings",
    "Account settings",
    "অ্যাকাউন্ট সেটিংস",
    "settings",
  ),
];

export const categoryLabels = {
  passenger: { en: "Ride sharing", bn: "রাইড শেয়ারিং" },
  delivery: { en: "Delivery & courier", bn: "ডেলিভারি ও কুরিয়ার" },
  cargo: { en: "Cargo & logistics", bn: "কার্গো ও লজিস্টিকস" },
  moving: { en: "House shifting", bn: "বাসা বদল" },
};
export type Category = keyof typeof categoryLabels;
export type PreviewCompany = "dhaka" | "gazipur";

interface SampleCompany {
  name: Label;
  role: Label;
  categories: readonly Category[];
  sections: readonly string[];
}

// Each membership is a fixed illustration. Live company grants come from the backend.
export const sampleCompanies: Record<PreviewCompany, SampleCompany> = {
  dhaka: {
    name: { en: "Dhaka Transport Co.", bn: "ঢাকা ট্রান্সপোর্ট কোং" },
    role: { en: "Fleet owner", bn: "ফ্লিট মালিক" },
    categories: ["passenger", "delivery", "cargo", "moving"],
    sections: fleetNav.map(({ id }) => id),
  },
  gazipur: {
    name: { en: "Gazipur Freight", bn: "গাজীপুর ফ্রেইট" },
    role: { en: "Dispatcher", bn: "ডিসপ্যাচার" },
    categories: ["cargo", "delivery"],
    sections: [
      "home",
      "bookings",
      "dispatch",
      "schedule",
      "tracking",
      "vehicles",
      "drivers",
      "maintenance",
      "intelligence",
      "notifications",
      "support",
      "settings",
    ],
  },
};

export interface FleetScope {
  workspaceId: PreviewCompany;
  category: Category | "all";
}

export function previewScope(params: URLSearchParams): FleetScope | null {
  const workspaceId = params.get("company") ?? "dhaka";
  if (workspaceId !== "dhaka" && workspaceId !== "gazipur") return null;
  const category = params.get("category") ?? "all";
  if (category === "all") return { workspaceId, category };
  const allowed = sampleCompanies[workspaceId].categories.find(
    (c) => category === c,
  );
  return allowed ? { workspaceId, category: allowed } : null;
}

export function previewHref(path: string, scope: FleetScope) {
  const url = new URL(path, "https://fleet.invalid");
  url.searchParams.set("preview", "1");
  if (scope.workspaceId !== "dhaka")
    url.searchParams.set("company", scope.workspaceId);
  else url.searchParams.delete("company");
  if (scope.category !== "all")
    url.searchParams.set("category", scope.category);
  else url.searchParams.delete("category");
  return url.pathname + url.search + url.hash;
}
