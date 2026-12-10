import { Link, useSearchParams } from "react-router";
import { useWorkspace } from "../components/shell";
import { Empty, SectionTitle } from "../components/ui";
import type { PageData } from "../lib/types";
import { SettingsView } from "../views/settings";
import { SupportInbox } from "../views/support";
import { FleetHome, FleetOverview } from "./overview";
import { FleetOperations } from "./operations";
import { FleetReview } from "./review";
import { FleetNotifications } from "./assistance";
import { fleetNav, previewScope, sampleCompanies } from "./navigation";

const operationPages = [
  "bookings",
  "dispatch",
  "schedule",
  "tracking",
  "vehicles",
  "drivers",
  "maintenance",
  "onboarding",
];

export function FleetPage({ data }: { data: PageData }) {
  const { t, language, previewAvailable } = useWorkspace();
  const [params] = useSearchParams();
  const { section, preview } = data;
  const scope = preview ? previewScope(params) : null;
  if (section === "settings") return <SettingsView data={data} />;
  if (section === "support") return <SupportInbox data={data} />;
  if (section === "home")
    return scope ? <FleetOverview scope={scope} /> : <FleetHome />;
  if (
    !scope ||
    !sampleCompanies[scope.workspaceId].sections.includes(section)
  ) {
    const item = fleetNav.find((n) => n.id === section);
    return (
      <>
        <SectionTitle
          title={
            item?.title[language] ?? t("Fleet workspace", "ফ্লিট ওয়ার্কস্পেস")
          }
        />
        <section className="panel">
          <Empty
            icon="lock"
            title={t("Company access required", "প্রতিষ্ঠানের অনুমতি প্রয়োজন")}
            description={t(
              "This module requires a verified fleet membership and a connected company service.",
              "এই মডিউলের জন্য যাচাইকৃত ফ্লিট সদস্যপদ ও সংযুক্ত প্রাতিষ্ঠানিক সেবা প্রয়োজন।",
            )}
            action={
              previewAvailable && (
                <Link
                  className="button secondary"
                  to={`/workspace/${section}?preview=1`}
                >
                  {t("View sample workspace", "নমুনা ওয়ার্কস্পেস দেখুন")}
                </Link>
              )
            }
          />
        </section>
      </>
    );
  }
  if (section === "notifications") return <FleetNotifications />;
  if (operationPages.includes(section))
    return (
      <FleetOperations
        key={section + scope.category}
        section={section}
        category={scope.category}
      />
    );
  return (
    <FleetReview key={section + scope.category} section={section} {...scope} />
  );
}
