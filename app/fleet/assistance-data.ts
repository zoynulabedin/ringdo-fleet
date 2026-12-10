import { label, type Label } from "../portal";
import type { PreviewCompany } from "./navigation";

export type AssistanceWorkspace = PreviewCompany;
export type CaseCategory = keyof typeof caseCategories;
export const caseCategories = {
  complaint: label("Service complaint", "সেবার অভিযোগ"),
  dispute: label("Financial dispute", "আর্থিক বিরোধ"),
  safety: label("Safety incident", "নিরাপত্তা ঘটনা"),
  damage: label("Reported damage", "ক্ষতির প্রতিবেদন"),
  insurance: label("Existing insurance claim", "বিদ্যমান বিমা দাবি"),
  compensation: label("Compensation review", "ক্ষতিপূরণ পর্যালোচনা"),
};

export interface SampleCase {
  id: string;
  category: CaseCategory;
  subject: Label;
  status: "open" | "resolved";
  messages: { body: Label; from: "user" | "agent" }[];
}

export function initialCases(workspace: AssistanceWorkspace): SampleCase[] {
  return workspace === "dhaka"
    ? [
        {
          id: "DHK-S104",
          category: "damage",
          subject: label(
            "Cargo packaging at handover",
            "হস্তান্তরের সময় পণ্যের মোড়ক",
          ),
          status: "open",
          messages: [
            {
              from: "user",
              body: label(
                "A box was dented at handover. Can someone review the delivery record?",
                "হস্তান্তরের সময় একটি বাক্সে দাগ ছিল। ডেলিভারির তথ্য পর্যালোচনা করতে পারবেন?",
              ),
            },
            {
              from: "agent",
              body: label(
                "The handover record is awaiting human review.",
                "হস্তান্তরের তথ্য মানব প্রতিনিধির পর্যালোচনার অপেক্ষায় আছে।",
              ),
            },
          ],
        },
        {
          id: "DHK-S098",
          category: "dispute",
          subject: label(
            "Settlement reference missing",
            "নিষ্পত্তির রেফারেন্স পাওয়া যায়নি",
          ),
          status: "open",
          messages: [
            {
              from: "user",
              body: label(
                "Please review the missing reference on the settlement statement.",
                "নিষ্পত্তির বিবরণীতে রেফারেন্সটি পাওয়া যায়নি। অনুগ্রহ করে দেখুন।",
              ),
            },
          ],
        },
      ]
    : [
        {
          id: "GAZ-S203",
          category: "complaint",
          subject: label("Pickup time correction", "পিকআপের সময় সংশোধন"),
          status: "resolved",
          messages: [
            {
              from: "user",
              body: label(
                "The pickup time on the receipt needs review.",
                "রসিদের পিকআপের সময়টি পরীক্ষা করা দরকার।",
              ),
            },
            {
              from: "agent",
              body: label(
                "The corrected time is now recorded in this sample case.",
                "নমুনা কেসে সংশোধিত সময়টি যোগ হয়েছে।",
              ),
            },
          ],
        },
      ];
}

const alertCategories = {
  safety: label("Safety", "নিরাপত্তা"),
  dispatch: label("Dispatch", "ডিসপ্যাচ"),
  support: label("Support", "সহায়তা"),
};
export { alertCategories };

export interface FleetAlert {
  id: string;
  category: keyof typeof alertCategories;
  title: Label;
  detail: Label;
  priority: "urgent" | "normal";
  destination: "support" | "dispatch";
  caseId?: string;
  expired?: boolean;
}

export function workspaceAlerts(workspace: AssistanceWorkspace): FleetAlert[] {
  const dhaka = workspace === "dhaka";
  return [
    {
      id: workspace + "-safety",
      category: "safety",
      title: dhaka
        ? label("Handover safety review", "হস্তান্তরের নিরাপত্তা পর্যালোচনা")
        : label("Pickup safety review", "পিকআপের নিরাপত্তা পর্যালোচনা"),
      detail: label(
        "Contact a human reviewer about the reported issue.",
        "রিপোর্ট করা বিষয়টি নিয়ে মানব প্রতিনিধির সঙ্গে যোগাযোগ করুন।",
      ),
      priority: "urgent",
      destination: "support",
    },
    {
      id: workspace + "-case",
      caseId: dhaka ? "DHK-S104" : "GAZ-S203",
      category: "support",
      title: dhaka
        ? label("Case DHK-S104 has a reply", "DHK-S104 কেসে উত্তর এসেছে")
        : label("Case GAZ-S203 updated", "GAZ-S203 কেসে নতুন তথ্য"),
      detail: label(
        "Open the case history to review the support update.",
        "সহায়তার নতুন তথ্য দেখতে কেসের ইতিহাস খুলুন।",
      ),
      priority: "normal",
      destination: "support",
    },
    {
      id: workspace + "-dispatch",
      category: "dispatch",
      title: label(
        "Assignment review window ended",
        "বরাদ্দ পর্যালোচনার সময় শেষ",
      ),
      detail: label(
        "This earlier request has expired.",
        "আগের এই অনুরোধের মেয়াদ শেষ হয়েছে।",
      ),
      priority: "normal",
      destination: "dispatch",
      expired: true,
    },
  ];
}

export function visibleFleetAlerts(
  alerts: FleetAlert[],
  allowedSections: readonly string[],
) {
  return alerts.filter((alert) => allowedSections.includes(alert.destination));
}

export function inboxAlerts(
  alerts: FleetAlert[],
  read: Set<string>,
  showRoutine: boolean,
  unreadOnly: boolean,
) {
  return alerts.filter(
    (alert) =>
      (showRoutine || alert.priority === "urgent") &&
      (!unreadOnly || (!alert.expired && !read.has(alert.id))),
  );
}

export function alertPath(
  alert: FleetAlert,
  allowedSections: readonly string[],
) {
  if (alert.expired || !allowedSections.includes(alert.destination))
    return null;
  const path = "/workspace/" + alert.destination;
  if (alert.caseId) return path + "?case=" + encodeURIComponent(alert.caseId);
  if (alert.category === "safety") return path + "?action=urgent";
  return path;
}
