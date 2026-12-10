import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useWorkspace } from "../components/shell";
import { Icon } from "../components/icon";
import { Badge, Empty, Modal, SectionTitle } from "../components/ui";
import { money } from "../lib/domain";
import { label } from "../portal";
import {
  categoryName,
  includesCategory,
  type FleetCategoryFilter,
  type FleetWorkspaceId,
} from "./operations-data";
import { useFleetOperations } from "./operations";
import { fleetNav, sampleCompanies } from "./navigation";
import {
  measures,
  statementViews,
  statementsFor,
  settlementState,
  total,
  type FinancialSection,
  type Measure,
  type SampleStatement,
} from "./review-data";
import "./review.css";

interface ReviewProps {
  section: string;
  category: FleetCategoryFilter;
  workspaceId: FleetWorkspaceId;
}

const settlementNames = {
  matched: label("Reconciled", "মিলেছে"),
  outstanding: label("Awaiting collection", "আদায়ের অপেক্ষায়"),
  unmatched: label("Evidence missing", "প্রমাণ অনুপস্থিত"),
};

function useReportFormat() {
  const { t, language } = useWorkspace();
  const locale = language === "bn" ? "bn-BD" : "en-BD";
  const unavailable = t("Unavailable", "তথ্য পাওয়া যায়নি");
  return {
    amount: (minor: number | null) =>
      minor === null ? unavailable : money(minor, "BDT", locale),
    number: (value: number | null) =>
      value === null ? unavailable : value.toLocaleString(locale),
    day: (value: string) =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Dhaka",
      }).format(new Date(value + "T12:00:00+06:00")),
  };
}

function DetailLine({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function StatementDetails({
  row,
  section,
  onClose,
}: {
  row: SampleStatement;
  section: FinancialSection;
  onClose: () => void;
}) {
  const { t, language } = useWorkspace();
  const { amount, number, day } = useReportFormat();
  const { detail } = statementViews[section];
  return (
    <Modal title={row.reference} onClose={onClose}>
      <p>
        {t(...categoryName(row.category))} · {day(row.date)} · {row.vehicle}
      </p>
      <div className="record-details">
        <dl>
          {section === "expenses" && (
            <>
              <DetailLine term={t("Expense type", "ব্যয়ের ধরন")}>
                {row.expense.kind[language]}
              </DetailLine>
              <DetailLine term={t("Original payer", "মূল পরিশোধকারী")}>
                {row.expense.payer === "worker"
                  ? row.worker
                  : t("Company", "প্রতিষ্ঠান")}
              </DetailLine>
              <DetailLine term={t("Receipt reference", "রসিদের রেফারেন্স")}>
                {row.reference}-E
              </DetailLine>
              <DetailLine term={t("Receipt evidence", "রসিদের প্রমাণ")}>
                {t(
                  "Sample receipt recorded · independent review pending",
                  "নমুনা রসিদ নথিভুক্ত · স্বতন্ত্র পর্যালোচনা বাকি",
                )}
              </DetailLine>
              <DetailLine term={t("Reimbursement status", "খরচ ফেরতের অবস্থা")}>
                {row.expense.payer === "company"
                  ? t("Paid directly", "সরাসরি পরিশোধিত")
                  : row.expense.reimbursed
                    ? t("Reimbursed", "ফেরত দেওয়া হয়েছে")
                    : t("Due to worker", "কর্মীকে ফেরতযোগ্য")}
              </DetailLine>
            </>
          )}
          {section === "payroll" && (
            <>
              <DetailLine term={t("Worker", "কর্মী")}>{row.worker}</DetailLine>
              <DetailLine term={t("Compensation basis", "মজুরির ভিত্তি")}>
                {row.wageBasis[language]}
              </DetailLine>
            </>
          )}
          {section === "settlements" && (
            <>
              <DetailLine term={t("Service status", "সেবার অবস্থা")}>
                {t("Completed", "সম্পন্ন")}
              </DetailLine>
              <DetailLine term={t("Reconciliation", "হিসাব সমন্বয়")}>
                {settlementNames[settlementState(row)][language]}
              </DetailLine>
              <DetailLine term={t("Service beneficiary", "সেবার আয় প্রাপক")}>
                {t("Fleet company", "ফ্লিট প্রতিষ্ঠান")}
              </DetailLine>
              {row.category === "delivery" && (
                <DetailLine term={t("Statement scope", "বিবরণীর পরিসর")}>
                  {t(
                    "Originating branch delivery service only",
                    "শুধু উৎস শাখার ডেলিভারি সেবা",
                  )}
                </DetailLine>
              )}
            </>
          )}
          {detail.map((key) => (
            <DetailLine key={key} term={measures[key].name[language]}>
              {amount(measures[key].read(row))}
            </DetailLine>
          ))}
          {section === "reports" && (
            <>
              <DetailLine
                term={t("In-service distance (km)", "সেবার দূরত্ব (কিমি)")}
              >
                {number(row.loadedKm)}
              </DetailLine>
              <DetailLine
                term={t("Empty travel (km)", "খালি চলার দূরত্ব (কিমি)")}
              >
                {number(row.emptyKm)}
              </DetailLine>
            </>
          )}
        </dl>
      </div>
    </Modal>
  );
}

function FinancialReview({
  section,
  category,
  workspaceId,
}: ReviewProps & { section: FinancialSection }) {
  const { t, language } = useWorkspace();
  const format = useReportFormat();
  const [date, setDate] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [query, setQuery] = useState("");
  const [settlement, setSettlement] = useState("");
  const [reference, setReference] = useState("");
  const view = statementViews[section];
  const scoped = statementsFor(workspaceId, category);
  const search = query.trim().toLowerCase();
  const rows = scoped.filter(
    (row) =>
      (!date || row.date === date) &&
      (!vehicle || row.vehicle === vehicle) &&
      (!settlement || settlementState(row) === settlement) &&
      (!search ||
        [row.reference, row.worker].some((value) =>
          value.toLowerCase().includes(search),
        )),
  );
  const selected = rows.find((row) => row.reference === reference);
  const metric = (key: Measure) =>
    format.amount(total(rows, measures[key].read));
  const showSettlement = section === "settlements" || section === "reports";
  const filtersActive = Boolean(date || vehicle || query || settlement);
  const reset = () => {
    setDate("");
    setVehicle("");
    setQuery("");
    setSettlement("");
  };
  return (
    <>
      <SectionTitle
        title={view.title[language]}
        subtitle={view.description[language]}
      />
      <section
        className="fleet-review-filters"
        aria-label={t("Statement filters", "বিবরণীর ফিল্টার")}
      >
        <label className="field">
          <span>{t("Market date", "বাজারের তারিখ")} · Asia/Dhaka</span>
          <select
            value={date}
            onChange={(event) => setDate(event.target.value)}
          >
            <option value="">{t("All sample dates", "সব নমুনা তারিখ")}</option>
            {[...new Set(scoped.map((row) => row.date))]
              .sort()
              .reverse()
              .map((value) => (
                <option key={value} value={value}>
                  {format.day(value)}
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          <span>{t("Vehicle", "গাড়ি")}</span>
          <select
            value={vehicle}
            onChange={(event) => setVehicle(event.target.value)}
          >
            <option value="">
              {t("All vehicles in scope", "এই পরিসরের সব গাড়ি")}
            </option>
            {[...new Set(scoped.map((row) => row.vehicle))].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        {showSettlement && (
          <label className="field">
            <span>{t("Receipt state", "প্রাপ্তির অবস্থা")}</span>
            <select
              value={settlement}
              onChange={(event) => setSettlement(event.target.value)}
            >
              <option value="">{t("All states", "সব অবস্থা")}</option>
              {Object.entries(settlementNames).map(([key, name]) => (
                <option key={key} value={key}>
                  {name[language]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span>{t("Booking or worker ID", "বুকিং বা কর্মীর আইডি")}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {filtersActive && (
          <button type="button" className="text-button" onClick={reset}>
            {t("Clear filters", "ফিল্টার মুছুন")}
          </button>
        )}
      </section>
      {rows.length ? (
        <>
          <dl className="fleet-review-metrics">
            {view.summary.map((key) => (
              <div key={key}>
                <dt>{measures[key].name[language]}</dt>
                <dd>{metric(key)}</dd>
              </div>
            ))}
          </dl>
          <section className="panel fleet-review-statements">
            <div className="panel-heading">
              <div>
                <h3>{t("Completed job statements", "সম্পন্ন কাজের বিবরণী")}</h3>
                <p>
                  {t(
                    "Select a reference to review its source amounts.",
                    "মূল অঙ্ক দেখতে রেফারেন্স নির্বাচন করুন।",
                  )}
                </p>
              </div>
              <Badge>{format.number(rows.length)}</Badge>
            </div>
            <div
              className="table-scroll"
              role="region"
              tabIndex={0}
              aria-label={view.title[language]}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("Booking", "বুকিং")}</th>
                    <th scope="col">
                      {section === "payroll"
                        ? t("Worker", "কর্মী")
                        : t("Vehicle", "গাড়ি")}
                    </th>
                    {view.columns.map((key) => (
                      <th key={key} scope="col">
                        {measures[key].name[language]}
                      </th>
                    ))}
                    {showSettlement && (
                      <th scope="col">
                        {t("Receipt state", "প্রাপ্তির অবস্থা")}
                      </th>
                    )}
                    {section === "expenses" && (
                      <th scope="col">{t("Expense type", "ব্যয়ের ধরন")}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.reference}>
                      <td>
                        <button
                          type="button"
                          className="table-record"
                          onClick={() => setReference(row.reference)}
                        >
                          <span className="record-icon">
                            <Icon name="file" size={17} />
                          </span>
                          <span>
                            <strong>{row.reference}</strong>
                            <small>
                              {format.day(row.date)} ·{" "}
                              {t(...categoryName(row.category))}
                            </small>
                          </span>
                        </button>
                      </td>
                      <td>
                        {section === "payroll" ? row.worker : row.vehicle}
                      </td>
                      {view.columns.map((key) => (
                        <td className="amount-cell" key={key}>
                          {format.amount(measures[key].read(row))}
                        </td>
                      ))}
                      {showSettlement && (
                        <td>
                          <Badge
                            tone={
                              settlementState(row) === "matched"
                                ? "green"
                                : "amber"
                            }
                          >
                            {settlementNames[settlementState(row)][language]}
                          </Badge>
                        </td>
                      )}
                      {section === "expenses" && (
                        <td>{row.expense.kind[language]}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {section === "reports" && (
            <section className="panel fleet-review-panel">
              <h3>{t("Vehicle use", "গাড়ির ব্যবহার")}</h3>
              <dl className="fleet-review-metrics">
                <div>
                  <dt>{t("Completed jobs", "সম্পন্ন কাজ")}</dt>
                  <dd>{format.number(rows.length)}</dd>
                </div>
                <div>
                  <dt>
                    {t("In-service distance (km)", "সেবার দূরত্ব (কিমি)")}
                  </dt>
                  <dd>{format.number(total(rows, (row) => row.loadedKm))}</dd>
                </div>
                <div>
                  <dt>{t("Empty travel (km)", "খালি চলার দূরত্ব (কিমি)")}</dt>
                  <dd>{format.number(total(rows, (row) => row.emptyKm))}</dd>
                </div>
              </dl>
              <ul className="fleet-review-utilization">
                {[...new Set(rows.map((row) => row.vehicle))].map((id) => {
                  const trips = rows.filter((row) => row.vehicle === id);
                  const loaded = total(trips, (row) => row.loadedKm) ?? 0;
                  const empty = total(trips, (row) => row.emptyKm);
                  const travel = empty === null ? null : loaded + empty;
                  const label = t(
                    "In-service share of distance",
                    "মোট দূরত্বে সেবার অংশ",
                  );
                  return (
                    <li key={id}>
                      <div>
                        <strong>{id}</strong>
                        <small>
                          {trips.map((trip) => trip.reference).join(" · ")}
                        </small>
                      </div>
                      <div>
                        <span>{label}</span>
                        <strong>
                          {travel
                            ? format.number(
                                Math.round((100 * loaded) / travel),
                              ) + "%"
                            : t("Unavailable", "তথ্য পাওয়া যায়নি")}
                        </strong>
                      </div>
                      {travel !== null && travel > 0 && (
                        <meter
                          aria-label={label + " · " + id}
                          min={0}
                          max={travel}
                          value={loaded}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {section === "accounting" && (
            <p className="fleet-review-note">
              {t(
                "Economic results include accrued wages, operating expenses, interest and depreciation. Cash movement uses confirmed receipts, payments, reimbursements and principal repayments. A missing component makes its total unavailable.",
                "অর্থনৈতিক ফলে প্রাপ্য মজুরি, পরিচালন ব্যয়, সুদ ও অবচয় অন্তর্ভুক্ত। নগদ প্রবাহে নিশ্চিত প্রাপ্তি, পরিশোধ, ব্যয় ফেরত ও মূলধন পরিশোধ ধরা হয়। কোনো উপাদানের তথ্য না থাকলে মোট দেখানো হয় না।",
              )}
            </p>
          )}
        </>
      ) : (
        <div className="panel">
          <Empty
            icon="filter"
            title={t("No matching statements", "কোনো বিবরণী মেলেনি")}
            description={t(
              "There are no sample jobs for this combination of company, category and filters.",
              "নির্বাচিত প্রতিষ্ঠান, বিভাগ ও ফিল্টারে নমুনা কাজ নেই।",
            )}
          />
        </div>
      )}
      {selected && (
        <StatementDetails
          row={selected}
          section={section}
          onClose={() => setReference("")}
        />
      )}
    </>
  );
}

function ComplianceReview({ category }: Pick<ReviewProps, "category">) {
  const { t, href } = useWorkspace();
  const state = useFleetOperations();
  const [filter, setFilter] = useState("");
  const scoped = state.vehicles.filter((v) =>
    includesCategory(v.categories, category),
  );
  const vehicles = scoped.filter(
    (v) => !filter || (filter === "held" ? v.held : v.rightToUse === "review"),
  );
  return (
    <>
      <SectionTitle
        title={t("Safety & compliance", "নিরাপত্তা ও সম্মতি")}
        subtitle={t(
          "Review vehicle restrictions, rights of use and the evidence needed for release.",
          "গাড়ির বিধিনিষেধ, ব্যবহারের অধিকার ও ছাড়পত্রের জন্য প্রয়োজনীয় প্রমাণ দেখুন।",
        )}
      />
      <section className="panel fleet-review-panel">
        <div className="fleet-review-heading">
          <h3>{t("Vehicle assurance register", "গাড়ির যাচাই তালিকা")}</h3>
          <select
            aria-label={t("Filter restrictions", "বিধিনিষেধ ফিল্টার")}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">{t("All vehicles", "সব গাড়ি")}</option>
            <option value="held">
              {t("Safety hold", "নিরাপত্তার জন্য স্থগিত")}
            </option>
            <option value="rights">
              {t("Usage rights under review", "ব্যবহারের অধিকার যাচাইাধীন")}
            </option>
          </select>
        </div>
        {vehicles.map((v) => (
          <details className="fleet-review-disclosure" key={v.id}>
            <summary>
              <span>
                <strong>{v.name}</strong>
                <small>
                  {v.id} ·{" "}
                  {v.categories.map((c) => t(...categoryName(c))).join(" / ")}
                </small>
              </span>
              <Badge
                tone={v.held || v.rightToUse === "review" ? "amber" : "neutral"}
              >
                {v.held
                  ? t("Safety hold", "নিরাপত্তার জন্য স্থগিত")
                  : v.rightToUse === "review"
                    ? t("Review required", "পর্যালোচনা প্রয়োজন")
                    : t("On register", "তালিকাভুক্ত")}
              </Badge>
            </summary>
            <div className="record-details">
              <dl>
                <DetailLine term={t("Right to use", "ব্যবহারের অধিকার")}>
                  {v.rightToUse === "owned"
                    ? t(
                        "Company-owned sample record",
                        "প্রতিষ্ঠানের মালিকানার নমুনা তথ্য",
                      )
                    : v.rightToUse === "leased"
                      ? t("Lease on sample record", "নমুনা ইজারা নথিভুক্ত")
                      : t("Evidence pending", "প্রমাণের অপেক্ষায়")}
                </DetailLine>
                <DetailLine
                  term={t("Insurance & permit checks", "বিমা ও পারমিট যাচাই")}
                >
                  {t(
                    "Issuer verification unavailable",
                    "ইস্যুকারীর যাচাই পাওয়া যায়নি",
                  )}
                </DetailLine>
                <DetailLine
                  term={t(
                    "Maintenance windows (Asia/Dhaka)",
                    "রক্ষণাবেক্ষণের সময় (Asia/Dhaka)",
                  )}
                >
                  {state.maintenance
                    .filter((window) => window.resourceId === v.id)
                    .map((window) => (
                      <div key={window.id}>
                        {window.id} · {window.start.replace("T", " ")} –{" "}
                        {window.end.replace("T", " ")}
                      </div>
                    ))}
                  {!state.maintenance.some(
                    (window) => window.resourceId === v.id,
                  ) && t("None scheduled", "সময়সূচিতে নেই")}
                </DetailLine>
                <DetailLine
                  term={t("Right-to-drive pairing", "চালনার অনুমোদিত জোড়া")}
                >
                  {state.drivers
                    .filter((d) => d.consented && d.vehicleIds.includes(v.id))
                    .map((d) => d.id)
                    .join(", ") ||
                    t("No pairing recorded", "জোড়া নথিভুক্ত নেই")}
                </DetailLine>
                <DetailLine term={t("Return to service", "সেবায় ফেরার শর্ত")}>
                  {v.held
                    ? t(
                        "Qualified inspection and independent clearance required",
                        "যোগ্য পরিদর্শক ও স্বতন্ত্র ছাড়পত্র প্রয়োজন",
                      )
                    : t(
                        "Each assignment requires current eligibility checks",
                        "প্রতি বরাদ্দে বর্তমান যোগ্যতা পরীক্ষা প্রয়োজন",
                      )}
                </DetailLine>
              </dl>
            </div>
          </details>
        ))}
        {!vehicles.length && (
          <Empty
            icon="shield"
            title={t("No matching vehicles", "কোনো গাড়ি মেলেনি")}
            description={t(
              "The register contains no vehicle with these filters.",
              "এই ফিল্টারে তালিকায় কোনো গাড়ি নেই।",
            )}
          />
        )}
      </section>
      <Link className="button secondary" to={href("/workspace/support")}>
        <Icon name="headphones" size={16} />
        {t(
          "Contact human support or request review",
          "মানব প্রতিনিধির সহায়তা বা পর্যালোচনার অনুরোধ",
        )}
      </Link>
    </>
  );
}

function TeamReview({ category, workspaceId }: Omit<ReviewProps, "section">) {
  const { language, t } = useWorkspace();
  const state = useFleetOperations();
  const company = sampleCompanies[workspaceId];
  const members = state.drivers.filter((d) =>
    includesCategory(d.categories, category),
  );
  return (
    <>
      <SectionTitle
        title={t("Team & delegated access", "দল ও অর্পিত অনুমতি")}
        subtitle={t(
          "Inspect this sample membership and the scope of each worker relationship.",
          "নমুনা সদস্যপদ ও প্রতিটি কর্মীর দায়িত্বের পরিসর দেখুন।",
        )}
      />
      <section className="panel fleet-review-panel">
        <h3>{company.name[language]}</h3>
        <details className="fleet-review-disclosure">
          <summary>
            <span>
              <strong>{company.role[language]}</strong>
              <small>
                {t("Your sample membership", "আপনার নমুনা সদস্যপদ")}
              </small>
            </span>
            <Icon name="down" size={16} />
          </summary>
          <p>
            {t(
              "Accessible sections in this company",
              "এই প্রতিষ্ঠানে প্রবেশযোগ্য বিভাগ",
            )}
          </p>
          <p>
            {fleetNav
              .filter((n) => company.sections.includes(n.id))
              .map((n) => n.title[language])
              .join(" · ")}
          </p>
        </details>
      </section>
      <section className="panel fleet-review-panel">
        <h3>{t("Worker relationships", "কর্মীর সম্পর্ক")}</h3>
        {members.map((person) => (
          <details key={person.id} className="fleet-review-disclosure">
            <summary>
              <span>
                <strong>{person.name}</strong>
                <small>
                  {person.id} ·{" "}
                  {person.role === "driver"
                    ? t("Driver", "চালক")
                    : t("Crew", "কর্মী")}
                </small>
              </span>
              <Badge tone={person.consented ? "green" : "amber"}>
                {person.consented
                  ? t("Consent recorded", "সম্মতি নথিভুক্ত")
                  : t("Consent pending", "সম্মতির অপেক্ষায়")}
              </Badge>
            </summary>
            <div className="record-details">
              <dl>
                <DetailLine term={t("Categories", "বিভাগ")}>
                  {person.categories
                    .map((c) => t(...categoryName(c)))
                    .join(" / ")}
                </DetailLine>
                <DetailLine
                  term={t(
                    "Company booking authority",
                    "প্রতিষ্ঠানের পক্ষে বুকিংয়ের অনুমতি",
                  )}
                >
                  {t("No delegation recorded", "অনুমতি অর্পণ নথিভুক্ত নেই")}
                </DetailLine>
                <DetailLine term={t("Task visibility", "কাজ দেখার অধিকার")}>
                  {person.consented
                    ? t("Own assigned work only", "শুধু নিজের বরাদ্দকৃত কাজ")
                    : t(
                        "Awaiting accepted membership",
                        "সদস্যপদ গ্রহণের অপেক্ষায়",
                      )}
                </DetailLine>
                <DetailLine
                  term={t("Finance access", "আর্থিক তথ্যে প্রবেশাধিকার")}
                >
                  {t(
                    "Company payroll restricted",
                    "প্রতিষ্ঠানের বেতন তালিকা সীমিত",
                  )}
                </DetailLine>
              </dl>
            </div>
          </details>
        ))}
      </section>
    </>
  );
}

function InsightsReview({
  category,
  workspaceId,
}: Omit<ReviewProps, "section">) {
  const { t, href } = useWorkspace();
  const state = useFleetOperations();
  const format = useReportFormat();
  const jobs = state.bookings.filter((b) =>
    includesCategory([b.category], category),
  );
  const unassigned = jobs.filter(
    (b) => b.phase === "accepted" && !b.assignment,
  );
  const held = state.vehicles.filter(
    (v) => v.held && includesCategory(v.categories, category),
  );
  const stale = state.observations.filter(
    (o) => o.status === "stale" && jobs.some((b) => b.id === o.bookingId),
  );
  const cards = [
    {
      title: t("Assignment review", "বরাদ্দ পর্যালোচনা"),
      icon: "route",
      path: "dispatch",
      facts: unassigned.map((b) => b.id),
      count: t(
        "Accepted jobs awaiting assignment",
        "বরাদ্দের অপেক্ষায় গৃহীত কাজ",
      ),
      recommendation: t(
        "Compare consent, capacity and overlapping shifts before choosing a vehicle and worker.",
        "গাড়ি ও কর্মী বাছার আগে সম্মতি, ধারণক্ষমতা ও শিফটের সংঘাত দেখুন।",
      ),
    },
    {
      title: t("Maintenance review", "রক্ষণাবেক্ষণ পর্যালোচনা"),
      icon: "tool",
      path: "maintenance",
      facts: held.map((v) => v.id),
      count: t("Vehicles on hold", "স্থগিত গাড়ি"),
      recommendation: t(
        "Check the inspection record and keep affected vehicles out of dispatch until qualified clearance.",
        "পরিদর্শনের তথ্য দেখুন এবং উপযুক্ত ছাড়পত্র পর্যন্ত সংশ্লিষ্ট গাড়ির বরাদ্দ স্থগিত রাখুন।",
      ),
    },
    {
      title: t("Tracking quality", "অবস্থান তথ্যের মান"),
      icon: "location",
      path: "tracking",
      facts: stale.map((o) => o.bookingId),
      count: t("Stale task observations", "কাজের পুরোনো অবস্থান তথ্য"),
      recommendation: t(
        "Request a task update through the authorized channel before relying on an older location.",
        "পুরোনো অবস্থানের ওপর নির্ভর করার আগে অনুমোদিত মাধ্যমে কাজের আপডেট নিন।",
      ),
    },
  ];
  if (sampleCompanies[workspaceId].sections.includes("accounting")) {
    const gaps = statementsFor(workspaceId, category).filter(
      (r) => r.depreciation === null || r.companyReceipt === null,
    );
    cards.push({
      title: t("Profitability evidence", "লাভ-ক্ষতির প্রমাণ"),
      icon: "chart",
      path: "accounting",
      facts: gaps.map((r) => r.reference),
      count: t("Statements with missing figures", "অসম্পূর্ণ অঙ্কের বিবরণী"),
      recommendation: t(
        "Review the missing statement components before using the economic or cash result.",
        "অর্থনৈতিক ফল বা নগদ প্রবাহ ব্যবহারের আগে বিবরণীর অসম্পূর্ণ উপাদান পর্যালোচনা করুন।",
      ),
    });
  }
  return (
    <>
      <SectionTitle
        title={t("Fleet intelligence", "ফ্লিট বিশ্লেষণ")}
        subtitle={t(
          "Advisory recommendations based on the selected company's sample records. A dispatcher reviews every assignment.",
          "নির্বাচিত প্রতিষ্ঠানের নমুনা তথ্যের ভিত্তিতে পরামর্শ। প্রতিটি বরাদ্দ একজন ডিসপ্যাচার পর্যালোচনা করেন।",
        )}
      />
      <div className="fleet-review-cards">
        {cards.map((card) => (
          <article key={card.path} className="panel fleet-review-panel">
            <Icon name={card.icon} />
            <h3>{card.title}</h3>
            <p>
              <strong>{format.number(card.facts.length)}</strong> · {card.count}
            </p>
            {card.facts.length > 0 && (
              <>
                <small>{card.facts.join(" · ")}</small>
                <p>{card.recommendation}</p>
              </>
            )}
            <Link className="text-button" to={href("/workspace/" + card.path)}>
              {t("Review records", "তথ্য পর্যালোচনা করুন")}
              <Icon name="arrow" size={14} />
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}

export function FleetReview(props: ReviewProps) {
  const { preview } = useWorkspace();
  if (
    !preview ||
    !sampleCompanies[props.workspaceId].sections.includes(props.section)
  )
    return null;
  if (props.section === "compliance")
    return <ComplianceReview category={props.category} />;
  if (props.section === "team") return <TeamReview {...props} />;
  if (props.section === "intelligence") return <InsightsReview {...props} />;
  if (Object.hasOwn(statementViews, props.section)) {
    return (
      <FinancialReview
        key={[props.section, props.workspaceId, props.category].join("/")}
        {...props}
        section={props.section as FinancialSection}
      />
    );
  }
  return null;
}
