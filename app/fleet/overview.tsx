import { Link } from "react-router";
import { useWorkspace } from "../components/shell";
import { Badge } from "../components/ui";
import { Icon } from "../components/icon";
import {
  categoryLabels,
  previewHref,
  sampleCompanies,
  type FleetScope,
} from "./navigation";
import { useFleetOperations } from "./operations";
import { fleetMetrics, snapshotTime, type Booking } from "./operations-data";

const shortcuts = [
  {
    section: "dispatch",
    icon: "route",
    title: ["Dispatch board", "ডিসপ্যাচ বোর্ড"],
    detail: [
      "Match accepted bookings with available vehicles and people.",
      "গৃহীত বুকিংয়ের জন্য গাড়ি ও কর্মী বাছাই করুন।",
    ],
  },
  {
    section: "vehicles",
    icon: "truck",
    title: ["Vehicle inventory", "গাড়ির তালিকা"],
    detail: [
      "Review vehicle capacity, usage rights and maintenance holds.",
      "গাড়ির ধারণক্ষমতা, ব্যবহারের অধিকার ও রক্ষণাবেক্ষণ দেখুন।",
    ],
  },
  {
    section: "reports",
    icon: "chart",
    title: ["Company reports", "প্রতিষ্ঠানের প্রতিবেদন"],
    detail: [
      "Reconcile fleet activity, operating expenses and earnings.",
      "ফ্লিটের কাজ, পরিচালন ব্যয় ও আয়ের হিসাব মেলান।",
    ],
  },
] as const;

export function FleetHome() {
  const { t, user, previewAvailable } = useWorkspace();
  return (
    <>
      <section className="fleet-hero fleet-welcome">
        <img src="/fleet-depot.jpg" alt="" fetchPriority="high" />
        <div className="fleet-hero-copy">
          <div className="fleet-hero-label">
            <Icon name="truck" size={17} />
            Ringdo Fleet
          </div>
          <h1>{t("Fleet operations", "ফ্লিট পরিচালনা")}</h1>
          <p>
            {t(
              "Manage bookings, vehicle readiness and dispatch across your fleet.",
              "আপনার ফ্লিটের বুকিং, গাড়ির প্রস্তুতি ও ডিসপ্যাচ পরিচালনা করুন।",
            )}
          </p>
          <div className="fleet-actions">
            {previewAvailable && (
              <Link className="fleet-hero-button" to="/?preview=1">
                {t("Explore the preview", "প্রিভিউ দেখুন")}
                <Icon name="arrow" size={16} />
              </Link>
            )}
            <Link
              className={
                previewAvailable ? "fleet-hero-link" : "fleet-hero-button"
              }
              to={user ? "/workspace/settings" : "/login"}
            >
              {user
                ? t("My account", "আমার অ্যাকাউন্ট")
                : t("Sign in", "সাইন ইন")}
              <Icon name="arrow" size={15} />
            </Link>
          </div>
        </div>
      </section>
      <section className="fleet-entry-panel">
        <div className="fleet-panel-title">
          <span className="fleet-section-icon">
            <Icon name="building" />
          </span>
          <div>
            <h2>{t("Company workspace", "প্রতিষ্ঠানের ওয়ার্কস্পেস")}</h2>
            <p>
              {user
                ? t(
                    "Your personal account is connected. Company records require verified fleet membership and permissions.",
                    "আপনার ব্যক্তিগত অ্যাকাউন্ট সংযুক্ত। প্রতিষ্ঠানের তথ্য দেখতে যাচাইকৃত ফ্লিট সদস্যপদ ও অনুমতি প্রয়োজন।",
                  )
                : t(
                    "Sign in for personal support and account settings. Company operations require a verified membership.",
                    "ব্যক্তিগত সহায়তা ও অ্যাকাউন্ট সেটিংসের জন্য সাইন ইন করুন। প্রতিষ্ঠানের কার্যক্রমের জন্য যাচাইকৃত সদস্যপদ প্রয়োজন।",
                  )}
            </p>
          </div>
        </div>
        <Link className="text-button" to="/workspace/support">
          {t("Personal support", "ব্যক্তিগত সহায়তা")}
          <Icon name="arrow" size={15} />
        </Link>
      </section>
      {previewAvailable && (
        <section className="fleet-shortcuts">
          <h2>
            {t("Explore the sample workspace", "নমুনা ওয়ার্কস্পেস ঘুরে দেখুন")}
          </h2>
          <div>
            {shortcuts.map((s) => (
              <Link
                key={s.section}
                to={"/workspace/" + s.section + "?preview=1"}
              >
                <span className="fleet-section-icon">
                  <Icon name={s.icon} />
                </span>
                <h3>{t(s.title[0], s.title[1])}</h3>
                <p>{t(s.detail[0], s.detail[1])}</p>
                <Icon name="arrow" size={18} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function FleetOverview({ scope }: { scope: FleetScope }) {
  const { t, language, href } = useWorkspace();
  const ops = useFleetOperations();
  const metrics = fleetMetrics(ops, scope.category);
  const bookings = ops.bookings.filter(
    (b) => scope.category === "all" || b.category === scope.category,
  );
  const queue = [...bookings].sort((a, b) => a.start.localeCompare(b.start));
  const number = new Intl.NumberFormat(language === "bn" ? "bn-BD" : "en-BD");
  const snapshot = new Intl.DateTimeFormat(
    language === "bn" ? "bn-BD" : "en-GB",
    {
      timeZone: "Asia/Dhaka",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    },
  ).format(new Date(snapshotTime + ":00+06:00"));
  const cards = [
    {
      section: "vehicles",
      icon: "truck",
      label: t("Fleet vehicles", "ফ্লিটের গাড়ি"),
      value: metrics.vehicles,
      note: t(
        `${number.format(metrics.availableVehicles)} available at snapshot`,
        `নমুনা সময়ে ${number.format(metrics.availableVehicles)}টি খালি`,
      ),
    },
    {
      section: "dispatch",
      icon: "route",
      label: t("Awaiting assignment", "বরাদ্দের অপেক্ষায়"),
      value: metrics.awaitingAssignment,
      note: t("Accepted bookings", "গৃহীত বুকিং"),
    },
    {
      section: "schedule",
      icon: "calendar",
      label: t("Assigned bookings", "বরাদ্দকৃত বুকিং"),
      value: metrics.assigned,
      note: t("With allocated resources", "গাড়ি ও কর্মী বরাদ্দ হয়েছে"),
    },
    {
      section: "maintenance",
      icon: "tool",
      label: t("Service windows", "সার্ভিসের সময়"),
      value: metrics.maintenance,
      note: t("Scheduled maintenance", "নির্ধারিত রক্ষণাবেক্ষণ"),
    },
  ];
  function status(b: Booking) {
    if (b.phase === "handover_review")
      return (
        <Badge tone="blue">
          {t("Handover in review", "হস্তান্তর পর্যালোচনায়")}
        </Badge>
      );
    if (b.phase === "in_service")
      return <Badge tone="green">{t("In service", "কাজ চলছে")}</Badge>;
    if (b.assignment)
      return <Badge tone="blue">{t("Assigned", "বরাদ্দকৃত")}</Badge>;
    if (b.phase === "offered") return <Badge>{t("Offer", "প্রস্তাব")}</Badge>;
    return (
      <Badge tone="amber">
        {t("Awaiting assignment", "বরাদ্দের অপেক্ষায়")}
      </Badge>
    );
  }
  return (
    <>
      <section className="fleet-hero">
        <img src="/fleet-depot.jpg" alt="" fetchPriority="high" />
        <div className="fleet-hero-copy">
          <div className="fleet-hero-label">
            <Icon name="clock" size={15} />
            {t("Sample snapshot", "নমুনা চিত্র")} · {snapshot} ·{" "}
            {t("Dhaka", "ঢাকা")}
          </div>
          <h1>{t("Fleet overview", "ফ্লিট এক নজরে")}</h1>
          <p>
            {t(
              "Vehicle availability, booking assignments and upcoming service.",
              "গাড়ির প্রাপ্যতা, বুকিং বরাদ্দ ও আসন্ন সার্ভিসের তথ্য।",
            )}
          </p>
          <Link className="fleet-hero-button" to={href("/workspace/dispatch")}>
            {t("Open dispatch board", "ডিসপ্যাচ বোর্ড খুলুন")}
            <Icon name="arrow" size={15} />
          </Link>
        </div>
      </section>
      <div className="fleet-metrics">
        {cards.map((c) => (
          <Link to={href("/workspace/" + c.section)} key={c.section}>
            <div>
              <span>{c.label}</span>
              <Icon name={c.icon} size={18} />
            </div>
            <strong>{number.format(c.value)}</strong>
            <small>{c.note}</small>
          </Link>
        ))}
      </div>
      <div className="fleet-overview-columns">
        <section className="panel fleet-running">
          <div className="panel-heading">
            <h2>{t("Booking schedule", "বুকিংয়ের সময়সূচি")}</h2>
            <Link className="text-button" to={href("/workspace/schedule")}>
              {t("View schedule", "সময়সূচি দেখুন")}
              <Icon name="arrow" size={14} />
            </Link>
          </div>
          <ul>
            {queue.map((b) => (
              <li key={b.id}>
                <span className="fleet-job-time">{b.start.slice(11)}</span>
                <div>
                  <strong>
                    <Link
                      to={href(
                        "/workspace/bookings?booking=" +
                          encodeURIComponent(b.id),
                      )}
                    >
                      {language === "bn" ? b.titleBn : b.title}
                    </Link>
                  </strong>
                  <small>
                    {b.id} · {categoryLabels[b.category][language]}
                  </small>
                </div>
                {status(b)}
              </li>
            ))}
          </ul>
          {!queue.length && (
            <p>
              {t("No bookings in this category.", "এই বিভাগে কোনো বুকিং নেই।")}
            </p>
          )}
        </section>
        <section className="panel fleet-mix">
          <div className="panel-heading">
            <h2>{t("Bookings by category", "বিভাগ অনুযায়ী বুকিং")}</h2>
            <Icon name="chart" size={18} />
          </div>
          {sampleCompanies[scope.workspaceId].categories
            .filter((c) => scope.category === "all" || c === scope.category)
            .map((c) => {
              const count = bookings.filter((b) => b.category === c).length;
              return (
                <Link
                  key={c}
                  className="fleet-bar"
                  to={previewHref("/workspace/bookings", {
                    ...scope,
                    category: c,
                  })}
                >
                  <span>
                    {categoryLabels[c][language]}
                    <strong>{number.format(count)}</strong>
                  </span>
                  <div>
                    <i
                      style={{
                        width:
                          (bookings.length
                            ? (count / bookings.length) * 100
                            : 0) + "%",
                      }}
                    />
                  </div>
                </Link>
              );
            })}
        </section>
      </div>
    </>
  );
}
