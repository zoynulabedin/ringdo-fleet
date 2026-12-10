import {
  createContext,
  useContext,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useSearchParams } from "react-router";
import { useWorkspace } from "../components/shell";
import { Icon } from "../components/icon";
import { Badge, Empty, Modal, SectionTitle } from "../components/ui";
import {
  applyFleetChange,
  assignmentIssue,
  categoryName,
  fleetMetrics,
  includesCategory,
  issueMessages,
  marketZone,
  sampleDay,
  seedFleet,
  type Booking,
  type Capacity,
  type Driver,
  type FleetCategory,
  type FleetCategoryFilter,
  type FleetChange,
  type FleetIssue,
  type FleetOperationsState,
  type FleetWorkspaceId,
  type PlannedWindow,
  type TextPair,
  type TimeWindow,
  type Vehicle,
} from "./operations-data";
import "./operations.css";
import { BookingReviewPanel } from "./booking-review";

interface OperationsContext extends FleetOperationsState {
  metrics: ReturnType<typeof fleetMetrics>;
  assignments: Booking[];
  apply: (change: FleetChange) => FleetIssue | undefined;
}
const Operations = createContext<OperationsContext | null>(null);
export function FleetOperationsProvider({
  workspaceId,
  categories,
  children,
}: {
  workspaceId: FleetWorkspaceId;
  categories: readonly FleetCategory[];
  children: ReactNode;
}) {
  return (
    <OperationsScope
      key={workspaceId + "/" + categories.join(",")}
      workspaceId={workspaceId}
      categories={categories}
    >
      {children}
    </OperationsScope>
  );
}
function OperationsScope({
  workspaceId,
  categories,
  children,
}: {
  workspaceId: FleetWorkspaceId;
  categories: readonly FleetCategory[];
  children: ReactNode;
}) {
  const [state, setState] = useState(() => seedFleet(workspaceId, categories));
  const current = useRef(state);
  function apply(change: FleetChange) {
    const result = applyFleetChange(current.current, change);
    if (!result.state) return result.issue;
    current.current = result.state;
    setState(result.state);
  }
  return (
    <Operations.Provider
      value={{
        ...state,
        metrics: fleetMetrics(state),
        assignments: state.bookings.filter((b) => b.assignment),
        apply,
      }}
    >
      {children}
    </Operations.Provider>
  );
}
export function useFleetOperations() {
  const context = useContext(Operations);
  if (!context) throw new Error("Preview operations provider is missing");
  return context;
}

type FilterProps = { category: FleetCategoryFilter };
function categoryList(
  categories: FleetCategory[],
  t: (en: string, bn: string) => string,
) {
  return categories.map((c) => t(...categoryName(c))).join(" · ");
}
function capacityLabel(
  capacity: Capacity | null,
  t: (en: string, bn: string) => string,
) {
  if (!capacity) return t("Awaiting review", "যাচাই বাকি");
  return (
    new Intl.NumberFormat(t("en-BD", "bn-BD")).format(capacity.value) +
    " " +
    (capacity.unit === "seats" ? t("seats", "আসন") : t("kg", "কেজি"))
  );
}
function windowLabel(window: TimeWindow) {
  const start = window.start.replace("T", " · ");
  const sameDay = window.start.slice(0, 10) === window.end.slice(0, 10);
  return (
    start +
    " – " +
    (sameDay ? window.end.slice(11) : window.end.replace("T", " · "))
  );
}
function FactList({ facts }: { facts: [string, ReactNode][] }) {
  return (
    <dl className="fleet-facts">
      {facts.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Alert({ issue }: { issue: FleetIssue | undefined }) {
  const { t } = useWorkspace();
  return issue ? (
    <p className="fleet-form-error" role="alert">
      {t(issueMessages[issue][0], issueMessages[issue][1])}
    </p>
  ) : null;
}
function NoRecords() {
  const { t } = useWorkspace();
  return (
    <Empty
      title={t("No matching records", "কোনো রেকর্ড মেলেনি")}
      description={t(
        "Check the selected category and filters.",
        "নির্বাচিত বিভাগ ও ফিল্টার দেখুন।",
      )}
    />
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Search({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="search-input">
      <Icon name="search" size={16} />
      <input
        aria-label={label}
        placeholder={label}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function AddButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button className="button primary" onClick={onClick}>
      <Icon name="plus" size={16} />
      {children}
    </button>
  );
}
function findText(query: string, ...values: string[]) {
  const needle = query.trim().toLocaleLowerCase();
  return values.some((v) => v.toLocaleLowerCase().includes(needle));
}
function draftId(prefix: string, state: FleetOperationsState) {
  return (
    (state.workspaceId === "dhaka" ? "DHK" : "GZP") +
    "-" +
    prefix +
    "-" +
    crypto.randomUUID().slice(0, 6).toUpperCase()
  );
}

function RegistrationForm({
  people,
  category,
  onClose,
}: { people: boolean; onClose: () => void } & FilterProps) {
  const state = useFleetOperations();
  const { t, notify } = useWorkspace();
  const [issue, setIssue] = useState<FleetIssue>();
  const choices = state.categories.filter((c) =>
    includesCategory([c], category),
  );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const error = state.apply({
      type: people ? "invite" : "register",
      id: draftId(people ? "D" : "V", state),
      name: String(f.get("name")),
      category: f.get("category") as FleetCategory,
    });
    if (error) {
      setIssue(error);
      return;
    }
    notify(
      t(
        "Preview draft saved for review.",
        "পর্যালোচনার জন্য প্রিভিউ খসড়া সংরক্ষিত হয়েছে।",
      ),
    );
    onClose();
  }
  return (
    <Modal
      title={
        people
          ? t("Draft worker invitation", "কর্মীর আমন্ত্রণের খসড়া")
          : t("Draft vehicle registration", "গাড়ি নিবন্ধনের খসড়া")
      }
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <Field
          label={
            people
              ? t("Sample worker name", "নমুনা কর্মীর নাম")
              : t("Sample vehicle name", "নমুনা গাড়ির নাম")
          }
        >
          <input required name="name" maxLength={80} />
        </Field>
        <Field label={t("Requested capability", "আবেদনের বিভাগ")}>
          <select name="category">
            {choices.map((c) => (
              <option key={c} value={c}>
                {t(...categoryName(c))}
              </option>
            ))}
          </select>
        </Field>
        <p className="form-note">
          {people
            ? t(
                "A draft invitation needs worker consent and independent review. No invitation is sent.",
                "খসড়া আমন্ত্রণে কর্মীর সম্মতি ও স্বতন্ত্র পর্যালোচনা প্রয়োজন। কোনো আমন্ত্রণ পাঠানো হবে না।",
              )
            : t(
                "Ownership or right-to-use evidence and category approval are reviewed separately.",
                "মালিকানা বা ব্যবহারের অধিকার এবং বিভাগের অনুমোদন পৃথকভাবে যাচাই করা হয়।",
              )}
        </p>
        <Alert issue={issue} />
        <button className="button primary full">
          {t("Save preview draft", "প্রিভিউ খসড়া সংরক্ষণ")}
        </button>
      </form>
    </Modal>
  );
}
function Roster({ people, category }: { people: boolean } & FilterProps) {
  const state = useFleetOperations();
  const { t } = useWorkspace();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string>();
  const [adding, setAdding] = useState(false);
  const source: (Vehicle | Driver)[] = people ? state.drivers : state.vehicles;
  const records = source.filter(
    (r) =>
      includesCategory(r.categories, category) &&
      findText(query, r.name, r.id, categoryList(r.categories, t)),
  );
  const row = records.find((r) => r.id === selected);
  const status = (r: Vehicle | Driver) =>
    "held" in r && r.held
      ? t("Safety hold", "নিরাপত্তাজনিত বিধিনিষেধ")
      : r.eligible
        ? t("Reviewed", "পর্যালোচিত")
        : t("Review pending", "পর্যালোচনা বাকি");
  function profile(r: Vehicle | Driver) {
    const facts: [string, ReactNode][] = [
      [t("Reference", "নম্বর"), r.id],
      [t("Category", "বিভাগ"), categoryList(r.categories, t)],
      [t("Review", "পর্যালোচনা"), status(r)],
    ];
    if ("vehicleIds" in r) {
      facts.push([
        t("Membership", "সদস্যপদ"),
        r.consented
          ? t(
              "Accepted · worker consent recorded",
              "গৃহীত · কর্মীর সম্মতি নথিভুক্ত",
            )
          : t(
              "Invitation draft · consent pending",
              "আমন্ত্রণের খসড়া · সম্মতি বাকি",
            ),
      ]);
      if (r.role === "driver")
        facts.push([
          t("Authorized vehicle relationships", "অনুমোদিত গাড়ির সম্পর্ক"),
          state.vehicles
            .filter((v) => r.vehicleIds.includes(v.id))
            .map((v) => v.name)
            .join(", ") || t("None reviewed", "কোনোটির পর্যালোচনা হয়নি"),
        ]);
    } else {
      facts.push(
        [
          t("Asset relationship", "গাড়ির অধিকার"),
          r.rightToUse === "owned"
            ? t("Company owned", "প্রতিষ্ঠানের মালিকানাধীন")
            : r.rightToUse === "leased"
              ? t("Reviewed lease", "যাচাইকৃত ইজারা")
              : t("Evidence pending", "প্রমাণ অপেক্ষমাণ"),
        ],
        [
          t("Recorded capacity", "নথিভুক্ত ধারণক্ষমতা"),
          capacityLabel(r.capacity, t),
        ],
        [
          t("Condition", "অবস্থা"),
          r.held
            ? t(
                "Restricted pending qualified return-to-service assessment",
                "যোগ্য মূল্যায়ন সাপেক্ষে কাজে ফেরা স্থগিত",
              )
            : r.eligible
              ? t(
                  "No recorded safety hold",
                  "নিরাপত্তাজনিত বিধিনিষেধ নথিভুক্ত নেই",
                )
              : t("Assessment pending", "মূল্যায়ন বাকি"),
        ],
        [
          t("Linked drivers", "সংশ্লিষ্ট ড্রাইভার"),
          state.drivers
            .filter((d) => d.vehicleIds.includes(r.id))
            .map((d) => d.name)
            .join(", ") || t("None reviewed", "কোনোটির পর্যালোচনা হয়নি"),
        ],
      );
    }
    const jobs = state.assignments.filter(
      (b) =>
        b.assignment?.vehicleId === r.id ||
        b.assignment?.driverId === r.id ||
        b.assignment?.crewIds.includes(r.id),
    );
    facts.push([
      t("Assigned work", "বরাদ্দকৃত কাজ"),
      jobs.map((b) => b.id).join(", ") ||
        t("No assignments", "কোনো বরাদ্দ নেই"),
    ]);
    return facts;
  }
  return (
    <>
      <SectionTitle
        title={
          people
            ? t("Drivers & crew", "ড্রাইভার ও কর্মী")
            : t("Vehicle inventory", "গাড়ির তালিকা")
        }
        subtitle={
          people
            ? t(
                "Workspace membership, consent and vehicle relationships.",
                "ওয়ার্কস্পেসের সদস্যপদ, সম্মতি ও গাড়ির সম্পর্ক।",
              )
            : t(
                "Vehicle capacity, usage rights and operational restrictions.",
                "গাড়ির ধারণক্ষমতা, ব্যবহারের অধিকার এবং কার্যক্রমের বিধিনিষেধ।",
              )
        }
        action={
          state.workspaceId === "dhaka" && (
            <AddButton onClick={() => setAdding(true)}>
              {people
                ? t("Draft invitation", "আমন্ত্রণের খসড়া")
                : t("Register vehicle", "গাড়ি নিবন্ধন")}
            </AddButton>
          )
        }
      />
      <section className="panel">
        <div className="table-toolbar">
          <Search
            value={query}
            onChange={setQuery}
            label={t("Search name or reference", "নাম বা নম্বর খুঁজুন")}
          />
        </div>
        {records.length ? (
          <ul className="fleet-op-list">
            {records.map((r) => (
              <li key={r.id}>
                <button
                  className="fleet-op-row"
                  onClick={() => setSelected(r.id)}
                >
                  <span className="fleet-op-icon">
                    <Icon
                      name={
                        people
                          ? "users"
                          : r.categories.includes("passenger")
                            ? "car"
                            : "truck"
                      }
                    />
                  </span>
                  <span className="fleet-op-main">
                    <strong>{r.name}</strong>
                    <small>
                      {r.id} ·{" "}
                      {"kind" in r
                        ? t(...r.kind)
                        : r.role === "crew"
                          ? t(
                              "Moving / loading crew",
                              "স্থানান্তর / লোডিং কর্মী",
                            )
                          : t("Driver", "ড্রাইভার")}
                    </small>
                  </span>
                  <span className="fleet-op-secondary">
                    {categoryList(r.categories, t)}
                  </span>
                  <Badge
                    tone={
                      r.eligible && !("held" in r && r.held) ? "green" : "amber"
                    }
                  >
                    {status(r)}
                  </Badge>
                  <Icon name="arrow" size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <NoRecords />
        )}
      </section>
      {row && (
        <Modal title={row.name} onClose={() => setSelected(undefined)}>
          <FactList facts={profile(row)} />
        </Modal>
      )}
      {adding && (
        <RegistrationForm
          people={people}
          category={category}
          onClose={() => setAdding(false)}
        />
      )}
    </>
  );
}

function stage(job: Booking, t: (en: string, bn: string) => string) {
  if (job.phase === "handover_review")
    return t("Handover in review", "হস্তান্তর পর্যালোচনায়");
  if (job.phase === "in_service") return t("In service", "কাজ চলছে");
  if (job.assignment) return t("Assignment planned", "বরাদ্দ পরিকল্পিত");
  if (job.phase === "offered") return t("Offer pending", "প্রস্তাব অপেক্ষমাণ");
  return t("Awaiting assignment", "বরাদ্দের অপেক্ষায়");
}
function AssignmentPlanner({
  job,
  onClose,
}: {
  job: Booking;
  onClose: () => void;
}) {
  const state = useFleetOperations();
  const { t, notify } = useWorkspace();
  const [vehicleId, setVehicle] = useState("");
  const [driverId, setDriver] = useState("");
  const [issue, setIssue] = useState<FleetIssue>();
  const vehicles = state.vehicles.filter((v) =>
    v.categories.includes(job.category),
  );
  const drivers = state.drivers.filter(
    (d) => d.role === "driver" && d.categories.includes(job.category),
  );
  const pairs = vehicles.flatMap((v) =>
    drivers
      .filter((d) => !assignmentIssue(state, job.id, v.id, d.id))
      .map((d) => ({ vehicle: v, driver: d })),
  );
  const selectionIssue =
    vehicleId && driverId
      ? assignmentIssue(state, job.id, vehicleId, driverId)
      : null;
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = state.apply({
      type: "assign",
      bookingId: job.id,
      vehicleId,
      driverId,
    });
    if (result) {
      setIssue(result);
      return;
    }
    notify(
      t(
        "Assignment planned in this preview.",
        "প্রিভিউতে বরাদ্দ পরিকল্পনা সংরক্ষিত হয়েছে।",
      ),
    );
    onClose();
  }
  return (
    <form className="fleet-op-form" onSubmit={save}>
      <h3>{t("Plan resource assignment", "রিসোর্স বরাদ্দের পরিকল্পনা")}</h3>
      <details className="fleet-candidates">
        <summary>
          {t("Eligible sample pairs", "উপযুক্ত নমুনা জুটি")} ({pairs.length})
        </summary>
        <p>
          {t(
            "These pairs match the recorded category, consent, safety and resource windows.",
            "এই জুটিগুলো নথিভুক্ত বিভাগ, সম্মতি, নিরাপত্তা ও সময়সূচির সাথে সামঞ্জস্যপূর্ণ।",
          )}
        </p>
        {pairs.map(({ vehicle, driver }) => (
          <button
            type="button"
            key={vehicle.id + driver.id}
            className="button secondary"
            onClick={() => {
              setVehicle(vehicle.id);
              setDriver(driver.id);
              setIssue(undefined);
            }}
          >
            {vehicle.name} · {driver.name}
          </button>
        ))}
      </details>
      <Field label={t("Vehicle", "গাড়ি")}>
        <select
          required
          value={vehicleId}
          onChange={(e) => {
            setVehicle(e.target.value);
            setIssue(undefined);
          }}
        >
          <option value="">{t("Select vehicle", "গাড়ি বাছুন")}</option>
          {vehicles.map((v) => (
            <option value={v.id} key={v.id}>
              {v.name} · {v.id}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("Driver", "ড্রাইভার")}>
        <select
          required
          value={driverId}
          onChange={(e) => {
            setDriver(e.target.value);
            setIssue(undefined);
          }}
        >
          <option value="">{t("Select driver", "ড্রাইভার বাছুন")}</option>
          {drivers.map((d) => (
            <option value={d.id} key={d.id}>
              {d.name} · {d.id}
            </option>
          ))}
        </select>
      </Field>
      <Alert issue={issue ?? selectionIssue ?? undefined} />
      <button
        className="button primary full"
        disabled={!vehicleId || !driverId || !!selectionIssue}
      >
        {t("Save preview assignment", "প্রিভিউ বরাদ্দ সংরক্ষণ")}
      </button>
    </form>
  );
}
function BookingDetail({
  job,
  planning,
  onClose,
}: {
  job: Booking;
  planning: boolean;
  onClose: () => void;
}) {
  const state = useFleetOperations();
  const { t, href } = useWorkspace();
  const a = job.assignment;
  const facts: [string, ReactNode][] = [
    [t("Booking", "বুকিং"), job.id + " · " + t(...categoryName(job.category))],
    [t("Service window", "সেবার সময়"), windowLabel(job) + " · " + marketZone],
    [t("Route", "পথ"), job.from + " → " + job.to],
    [
      t("Required capacity", "প্রয়োজনীয় ধারণক্ষমতা"),
      capacityLabel(job.requiredCapacity, t),
    ],
    [t("Stage", "পর্যায়"), stage(job, t)],
    [t("Service scope", "সেবার পরিধি"), t(...job.brief)],
    [t("Recorded milestone", "নথিভুক্ত ধাপ"), t(...job.milestone)],
  ];
  if (a)
    facts.push([
      t("Assigned pair", "বরাদ্দকৃত জুটি"),
      (state.vehicles.find((v) => v.id === a.vehicleId)?.name ?? a.vehicleId) +
        " · " +
        (state.drivers.find((d) => d.id === a.driverId)?.name ?? a.driverId),
    ]);
  if (job.crewIds.length)
    facts.push([
      t("Required crew", "প্রয়োজনীয় কর্মী"),
      job.crewIds
        .map((id) => state.drivers.find((d) => d.id === id)?.name ?? id)
        .join(", "),
    ]);
  if (job.equipmentIds.length)
    facts.push([
      t("Exclusive equipment", "একক ব্যবহারের সরঞ্জাম"),
      job.equipmentIds
        .map((id) => {
          const item = state.equipment.find((e) => e.id === id);
          return item ? id + " · " + t(...item.name) : id;
        })
        .join(", "),
    ]);
  return (
    <Modal title={t(job.title, job.titleBn)} onClose={onClose}>
      <FactList facts={facts} />
      <BookingReviewPanel
        job={job}
        editable={state.workspaceId === "dhaka"}
        apply={state.apply}
      />
      {job.phase === "accepted" &&
        !a &&
        (planning ? (
          <AssignmentPlanner job={job} onClose={onClose} />
        ) : (
          <Link
            className="button secondary full"
            to={href(
              "/workspace/dispatch?booking=" + encodeURIComponent(job.id),
            )}
          >
            {t("Open in dispatch", "ডিসপ্যাচে দেখুন")}
            <Icon name="arrow" size={16} />
          </Link>
        ))}
    </Modal>
  );
}
function BookingBoard({
  category,
  planning,
}: { planning: boolean } & FilterProps) {
  const state = useFleetOperations();
  const { t } = useWorkspace();
  const [params] = useSearchParams();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<string | undefined>(
    params.get("booking") ?? undefined,
  );
  const visible = state.bookings.filter(
    (b) =>
      includesCategory([b.category], category) &&
      findText(query, b.id, b.title, b.titleBn, b.from, b.to) &&
      (status === "all" ||
        (status === "unassigned"
          ? b.phase === "accepted" && !b.assignment
          : status === "assigned"
            ? !!b.assignment
            : b.phase === "offered")),
  );
  const current = state.bookings.find(
    (b) => b.id === selected && includesCategory([b.category], category),
  );
  return (
    <>
      <SectionTitle
        title={
          planning
            ? t("Dispatch board", "ডিসপ্যাচ বোর্ড")
            : t("Bookings", "বুকিং")
        }
        subtitle={
          planning
            ? t(
                "Plan the exact vehicle, driver and required crew for each accepted booking.",
                "প্রতিটি গৃহীত বুকিংয়ের গাড়ি, ড্রাইভার ও প্রয়োজনীয় কর্মী বরাদ্দ করুন।",
              )
            : t(
                "Review each service window, scope and recorded milestone.",
                "প্রতিটি সেবার সময়, পরিধি ও নথিভুক্ত ধাপ দেখুন।",
              )
        }
      />
      <section className="panel">
        <div className="table-toolbar">
          <Search
            value={query}
            onChange={setQuery}
            label={t("Search booking or location", "বুকিং বা স্থান খুঁজুন")}
          />
          <select
            value={status}
            aria-label={t("Booking stage", "বুকিংয়ের পর্যায়")}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">{t("All stages", "সব পর্যায়")}</option>
            <option value="unassigned">
              {t("Awaiting assignment", "বরাদ্দের অপেক্ষায়")}
            </option>
            <option value="assigned">{t("Assigned", "বরাদ্দকৃত")}</option>
            <option value="offered">
              {t("Offer pending", "প্রস্তাব অপেক্ষমাণ")}
            </option>
          </select>
        </div>
        {visible.length ? (
          <ul className="fleet-op-list">
            {visible.map((job) => (
              <li key={job.id}>
                <button
                  className="fleet-op-row"
                  onClick={() => setSelected(job.id)}
                >
                  <span className="fleet-op-icon">
                    <Icon
                      name={
                        job.category === "passenger"
                          ? "car"
                          : job.category === "delivery"
                            ? "bag"
                            : "truck"
                      }
                    />
                  </span>
                  <span className="fleet-op-main">
                    <strong>{t(job.title, job.titleBn)}</strong>
                    <small>
                      {job.id} · {job.from} → {job.to}
                    </small>
                  </span>
                  <span className="fleet-op-secondary">
                    {t(...categoryName(job.category))}
                    <small>
                      {job.start.slice(11)} – {job.end.slice(11)}
                    </small>
                  </span>
                  <Badge tone={job.assignment ? "green" : "amber"}>
                    {stage(job, t)}
                  </Badge>
                  <Icon name="arrow" size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <NoRecords />
        )}
      </section>
      {current && (
        <BookingDetail
          job={current}
          planning={planning}
          onClose={() => setSelected(undefined)}
        />
      )}
    </>
  );
}

function WindowForm({
  maintenance,
  category,
  onClose,
}: { maintenance: boolean; onClose: () => void } & FilterProps) {
  const state = useFleetOperations();
  const { t, notify } = useWorkspace();
  const [issue, setIssue] = useState<FleetIssue>();
  const [kind, setKind] = useState<"shifts" | "unavailability">("shifts");
  const resources = (maintenance ? state.vehicles : state.drivers).filter((r) =>
    includesCategory(r.categories, category),
  );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const entry: PlannedWindow = {
      id: draftId(maintenance ? "M" : "W", state),
      resourceId: String(f.get("resource")),
      start: String(f.get("start")),
      end: String(f.get("end")),
      note: String(f.get("note")),
    };
    const error = state.apply({
      type: maintenance ? "maintenance" : kind,
      entry,
    });
    if (error) {
      setIssue(error);
      return;
    }
    notify(t("Preview schedule updated.", "প্রিভিউ সময়সূচি হালনাগাদ হয়েছে।"));
    onClose();
  }
  return (
    <Modal
      title={
        maintenance
          ? t("Plan maintenance", "রক্ষণাবেক্ষণের পরিকল্পনা")
          : t("Plan worker schedule", "কর্মীর সময়সূচি পরিকল্পনা")
      }
      onClose={onClose}
    >
      <form onSubmit={submit}>
        {!maintenance && (
          <Field label={t("Window type", "সময়ের ধরন")}>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
            >
              <option value="shifts">
                {t("Proposed shift", "প্রস্তাবিত শিফট")}
              </option>
              <option value="unavailability">
                {t("Agreed break or leave", "সম্মত বিরতি বা ছুটি")}
              </option>
            </select>
          </Field>
        )}
        <Field
          label={maintenance ? t("Vehicle", "গাড়ি") : t("Worker", "কর্মী")}
        >
          <select name="resource" required defaultValue="">
            <option value="">{t("Select resource", "রিসোর্স বাছুন")}</option>
            {resources.map((r) => (
              <option value={r.id} key={r.id}>
                {r.name} · {r.id}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Start", "শুরু") + " · " + marketZone}>
          <input
            type="datetime-local"
            name="start"
            defaultValue={sampleDay + "T14:00"}
            required
          />
        </Field>
        <Field label={t("End", "শেষ") + " · " + marketZone}>
          <input
            type="datetime-local"
            name="end"
            defaultValue={sampleDay + "T15:00"}
            required
          />
        </Field>
        <Field label={t("Reason", "কারণ")}>
          <input
            name="note"
            required
            maxLength={160}
            placeholder={
              maintenance
                ? t("e.g. Tyre inspection", "যেমন টায়ার পরীক্ষা")
                : t(
                    "e.g. Night shift or agreed break",
                    "যেমন রাতের শিফট বা সম্মত বিরতি",
                  )
            }
          />
        </Field>
        <Alert issue={issue} />
        <button className="button primary full">
          {t("Save preview window", "প্রিভিউ সময় সংরক্ষণ")}
        </button>
      </form>
    </Modal>
  );
}

function Schedule({
  category,
  maintenance,
}: { maintenance: boolean } & FilterProps) {
  const state = useFleetOperations();
  const { t } = useWorkspace();
  const [resource, setResource] = useState("all");
  const [day, setDay] = useState(sampleDay);
  const [add, setAdd] = useState(false);
  const resources = [
    ...state.vehicles,
    ...(maintenance ? [] : state.drivers),
  ].filter((r) => includesCategory(r.categories, category));
  const name = (id: string) => resources.find((r) => r.id === id)?.name ?? id;
  const resourceVisible = (id: string) =>
    resources.some((r) => r.id === id) &&
    (resource === "all" || resource === id);
  type ScheduleRow = TimeWindow & {
    id: string;
    title: string;
    kind: string;
    resources: string[];
  };
  const entries: ScheduleRow[] = [];
  for (const entry of state.maintenance) {
    if (resourceVisible(entry.resourceId))
      entries.push({
        ...entry,
        title: t(entry.note, entry.noteBn ?? entry.note),
        kind: t("Maintenance", "রক্ষণাবেক্ষণ"),
        resources: [entry.resourceId],
      });
  }
  if (!maintenance) {
    for (const b of state.assignments) {
      const a = b.assignment!;
      const ids = [a.vehicleId, a.driverId, ...a.crewIds];
      if (includesCategory([b.category], category) && ids.some(resourceVisible))
        entries.push({
          ...b,
          title: t(b.title, b.titleBn),
          kind: stage(b, t),
          resources: ids,
        });
    }
    const workerWindows = [
      ...state.shifts.map((entry) => ({
        ...entry,
        kind: entry.consentedCategories
          ? t("Consented shift", "সম্মত শিফট")
          : t("Proposed shift", "প্রস্তাবিত শিফট"),
      })),
      ...state.unavailability.map((entry) => ({
        ...entry,
        kind: t("Unavailable", "অনুপলব্ধ"),
      })),
    ];
    for (const entry of workerWindows) {
      if (resourceVisible(entry.resourceId))
        entries.push({
          ...entry,
          title: t(entry.note, entry.noteBn ?? entry.note),
          kind: entry.kind,
          resources: [entry.resourceId],
        });
    }
  }
  const visible = entries
    .filter(
      (e) => !day || (e.start < day + "T23:59:59" && e.end > day + "T00:00"),
    )
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  return (
    <>
      <SectionTitle
        title={
          maintenance
            ? t("Maintenance", "রক্ষণাবেক্ষণ")
            : t("Resource schedule", "রিসোর্স সময়সূচি")
        }
        subtitle={
          maintenance
            ? t(
                "Service windows reserve the vehicle. Safety holds need a qualified return-to-service assessment.",
                "সার্ভিসের সময়ে গাড়ি সংরক্ষিত থাকে। নিরাপত্তাজনিত বিধিনিষেধ তুলতে যোগ্য মূল্যায়ন প্রয়োজন।",
              )
            : t(
                "Review proposed shifts, assignments, maintenance and agreed breaks. Shift plans require worker confirmation.",
                "প্রস্তাবিত শিফট, বরাদ্দকৃত কাজ, রক্ষণাবেক্ষণ ও সম্মত বিরতি দেখুন। শিফট পরিকল্পনায় কর্মীর সম্মতি লাগবে।",
              )
        }
        action={
          state.workspaceId === "dhaka" && (
            <AddButton onClick={() => setAdd(true)}>
              {maintenance
                ? t("Plan service", "সার্ভিস পরিকল্পনা")
                : t("Plan worker schedule", "কর্মীর সময়সূচি পরিকল্পনা")}
            </AddButton>
          )
        }
      />
      <section className="panel">
        <div className="table-toolbar fleet-toolbar">
          <Field label={t("Resource", "রিসোর্স")}>
            <select
              value={resource}
              onChange={(e) => setResource(e.target.value)}
            >
              <option value="all">{t("All resources", "সব রিসোর্স")}</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.id}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Date", "তারিখ") + " · " + marketZone}>
            <input
              type="date"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </Field>
        </div>
        {visible.length ? (
          <ol className="fleet-op-list">
            {visible.map((e) => (
              <li key={e.id}>
                <div className="fleet-op-row">
                  <span className="fleet-op-icon">
                    <Icon name={maintenance ? "tool" : "calendar"} />
                  </span>
                  <span className="fleet-op-main">
                    <strong>{e.title}</strong>
                    <small>
                      {e.id} · {e.resources.map(name).join(" · ")}
                    </small>
                  </span>
                  <span className="fleet-op-secondary">{windowLabel(e)}</span>
                  <Badge>{e.kind}</Badge>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <NoRecords />
        )}
      </section>
      {add && (
        <WindowForm
          category={category}
          maintenance={maintenance}
          onClose={() => setAdd(false)}
        />
      )}
    </>
  );
}

function Tracking({ category }: FilterProps) {
  const state = useFleetOperations();
  const { t } = useWorkspace();
  const [freshness, setFreshness] = useState("all");
  const [selected, setSelected] = useState<string>();
  const [vehicleId, setVehicleId] = useState("all");
  const scoped = state.observations.flatMap((o) => {
    const job = state.bookings.find(
      (b) =>
        b.id === o.bookingId &&
        b.phase === "in_service" &&
        includesCategory([b.category], category),
    );
    const vehicle =
      job?.assignment &&
      state.vehicles.find((v) => v.id === job.assignment!.vehicleId);
    return job && vehicle ? [{ o, job, vehicle }] : [];
  });
  const visible = scoped.filter(
    ({ o, vehicle }) =>
      (freshness === "all" || o.status === freshness) &&
      (vehicleId === "all" || vehicle.id === vehicleId),
  );
  const current = visible.find(({ job }) => job.id === selected);
  return (
    <>
      <SectionTitle
        title={t("Fleet map", "ফ্লিট ম্যাপ")}
        subtitle={t(
          "Task-scoped sample observations as of 10 December, 09:15 (Asia/Dhaka).",
          "১০ ডিসেম্বর ০৯:১৫ (Asia/Dhaka) পর্যন্ত কাজভিত্তিক নমুনা অবস্থান।",
        )}
      />
      <section className="panel">
        <div className="table-toolbar">
          <select
            aria-label={t("Connectivity", "সংযোগ")}
            value={freshness}
            onChange={(e) => setFreshness(e.target.value)}
          >
            <option value="all">
              {t("All observations", "সব পর্যবেক্ষণ")}
            </option>
            <option value="observed">
              {t("Recent observation", "সাম্প্রতিক অবস্থান")}
            </option>
            <option value="stale">
              {t("Last known · stale", "শেষ অবস্থান · পুরোনো")}
            </option>
          </select>
          <select
            aria-label={t("Vehicle", "গাড়ি")}
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
          >
            <option value="all">
              {t("All observed vehicles", "পর্যবেক্ষিত সব গাড়ি")}
            </option>
            {scoped.map(({ vehicle, job }) => (
              <option key={job.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </div>
        {visible.length ? (
          <>
            <div
              className="fleet-observation-map"
              role="group"
              aria-label={t(
                "Schematic sample positions",
                "নমুনা অবস্থানের চিত্র",
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 720 250"
                preserveAspectRatio="none"
              >
                <rect fill="var(--fleet-map-land)" width="720" height="250" />
                <path
                  d="M490 -20 Q445 44 544 88 T526 164 T569 277"
                  fill="none"
                  stroke="var(--fleet-map-water)"
                  strokeWidth="51"
                />
                <path
                  d="M-30 72 L144 119 L350 65 L756 123 M-24 194 L183 180 L348 142 L649 211 L755 197 M69 -18 L143 118 L192 269 M298 -8 L348 65 L348 142 L400 257 M614 -15 L587 97 L644 205 L701 267"
                  fill="none"
                  stroke="var(--fleet-map-road)"
                  strokeWidth="8"
                />
                <path
                  d="M-18 131 L125 145 L235 120 M211 4 L250 91 L278 159 L313 237 M393 1 L410 76 L406 154 L470 239 M41 211 L111 187 L133 249"
                  fill="none"
                  stroke="var(--fleet-map-road)"
                  strokeWidth="3"
                />
              </svg>
              {visible.map(({ o, vehicle, job }) => (
                <button
                  key={job.id}
                  className={
                    "fleet-map-pin " + (o.status === "stale" ? "stale" : "")
                  }
                  style={{ left: o.x + "%", top: o.y + "%" }}
                  aria-label={
                    t("View observation for ", "অবস্থান দেখুন ") + vehicle.name
                  }
                  onClick={() => setSelected(job.id)}
                >
                  <Icon
                    name={job.category === "passenger" ? "car" : "truck"}
                    size={18}
                  />
                  {vehicle.name}
                </button>
              ))}
              <span className="fleet-map-caption">
                {t("Schematic · sample positions", "চিত্র · নমুনা অবস্থান")}
              </span>
            </div>
            <ul className="fleet-op-list">
              {visible.map(({ o, vehicle, job }) => (
                <li key={job.id}>
                  <button
                    className="fleet-op-row"
                    onClick={() => setSelected(job.id)}
                  >
                    <span className="fleet-op-main">
                      <strong>{vehicle.name}</strong>
                      <small>
                        {o.place} · {job.id}
                      </small>
                    </span>
                    <span className="fleet-op-secondary">
                      {o.at.slice(11)} · {marketZone}
                    </span>
                    <Badge tone={o.status === "stale" ? "amber" : "green"}>
                      {o.status === "stale"
                        ? t("Last known · stale", "শেষ অবস্থান · পুরোনো")
                        : t("Observed", "পর্যবেক্ষিত")}
                    </Badge>
                    <Icon name="arrow" size={15} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Empty
            icon="location"
            title={t("No matching observations", "কোনো অবস্থান মেলেনি")}
            description={t(
              "Positions appear only for active tasks with an authorized observation.",
              "শুধু সক্রিয় কাজের অনুমোদিত অবস্থান দেখানো হয়।",
            )}
          />
        )}
      </section>
      {current && (
        <Modal
          title={current.vehicle.name}
          onClose={() => setSelected(undefined)}
        >
          <FactList
            facts={[
              [t("Observation", "পর্যবেক্ষণ"), current.o.place],
              [
                t("Recorded at", "রেকর্ডের সময়"),
                current.o.at.replace("T", " · ") + " · " + marketZone,
              ],
              [t("Accuracy", "নির্ভুলতা"), "± " + current.o.accuracyM + " m"],
              [
                t("Active task", "সক্রিয় কাজ"),
                current.job.id +
                  " · " +
                  t(current.job.title, current.job.titleBn),
              ],
              [t("Milestone", "ধাপ"), t(...current.job.milestone)],
              [
                t("ETA", "পৌঁছানোর সময়"),
                t("Estimate unavailable", "পূর্বাভাস অনুপলব্ধ"),
              ],
            ]}
          />
        </Modal>
      )}
    </>
  );
}

function Onboarding() {
  const state = useFleetOperations();
  const { t, notify } = useWorkspace();
  const [edit, setEdit] = useState(false);
  const [issue, setIssue] = useState<FleetIssue>();
  const modelText: Record<
    FleetOperationsState["application"]["model"],
    TextPair
  > = {
    company: ["Company", "প্রতিষ্ঠান"],
    owner: ["Individual owner", "ব্যক্তিগত মালিক"],
    "owner-driver": ["Owner-driver", "মালিক-ড্রাইভার"],
  };
  const gates: [TextPair, TextPair][] = [
    [
      ["Account identity", "অ্যাকাউন্ট পরিচয়"],
      ["Identity review recorded", "পরিচয় পর্যালোচনা নথিভুক্ত"],
    ],
    [
      ["Operating authority / KYB", "পরিচালনার অধিকার / কেওয়াইবি"],
      [
        "Representative evidence under review",
        "প্রতিনিধির প্রমাণ পর্যালোচনাধীন",
      ],
    ],
    [
      ["Labour and payout", "শ্রম ও অর্থপ্রদান"],
      ["Independent review pending", "স্বতন্ত্র পর্যালোচনা বাকি"],
    ],
    [
      ["Market and category release", "বাজার ও বিভাগের ছাড়পত্র"],
      ["Release pending", "ছাড়পত্র অপেক্ষমাণ"],
    ],
    [
      ["Vehicle and worker readiness", "গাড়ি ও কর্মীর প্রস্তুতি"],
      ["Checked per assignment", "প্রতিটি বরাদ্দে যাচাই প্রযোজ্য"],
    ],
  ];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const error = state.apply({
      type: "application",
      draft: {
        model: f.get("model") as FleetOperationsState["application"]["model"],
        requested: f.getAll("requested") as FleetCategory[],
      },
    });
    if (error) {
      setIssue(error);
      return;
    }
    notify(
      t(
        "Application draft saved in this preview.",
        "প্রিভিউতে আবেদন খসড়া সংরক্ষিত হয়েছে।",
      ),
    );
    setEdit(false);
  }
  return (
    <>
      <SectionTitle
        title={t("Fleet onboarding", "ফ্লিট নিবন্ধন")}
        subtitle={t(
          "Review application intent and independent activation checks.",
          "আবেদনের উদ্দেশ্য এবং পৃথক সক্রিয়করণ যাচাই দেখুন।",
        )}
        action={
          state.workspaceId === "dhaka" && (
            <button
              className="button primary"
              onClick={() => {
                setEdit(true);
                setIssue(undefined);
              }}
            >
              {t("Edit preview draft", "প্রিভিউ খসড়া সম্পাদনা")}
            </button>
          )
        }
      />
      <section className="panel fleet-op-panel">
        <h3>{t("Application", "আবেদন")}</h3>
        <FactList
          facts={[
            [
              t("Operating model", "পরিচালনার ধরন"),
              t(...modelText[state.application.model]),
            ],
            [
              t("Requested categories", "আবেদনের বিভাগ"),
              categoryList(state.application.requested, t),
            ],
            [
              t("Status", "অবস্থা"),
              t("Draft · review required", "খসড়া · পর্যালোচনা প্রয়োজন"),
            ],
          ]}
        />
      </section>
      <section className="panel fleet-op-panel">
        <h3>{t("Independent review gates", "পৃথক যাচাই ধাপ")}</h3>
        <FactList
          facts={gates.map(([label, value]) => [t(...label), t(...value)])}
        />
      </section>
      {edit && (
        <Modal
          title={t("Application draft", "আবেদনের খসড়া")}
          onClose={() => setEdit(false)}
        >
          <form onSubmit={submit}>
            <Field label={t("Operating model", "পরিচালনার ধরন")}>
              <select name="model" defaultValue={state.application.model}>
                {Object.entries(modelText).map(([id, text]) => (
                  <option key={id} value={id}>
                    {t(...text)}
                  </option>
                ))}
              </select>
            </Field>
            <fieldset className="fleet-op-choices">
              <legend>{t("Requested categories", "আবেদনের বিভাগ")}</legend>
              {state.categories.map((c) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    name="requested"
                    value={c}
                    defaultChecked={state.application.requested.includes(c)}
                  />
                  {t(...categoryName(c))}
                </label>
              ))}
            </fieldset>
            <p className="form-note">
              {t(
                "Requested capabilities require separate review before activation.",
                "বিভাগ সক্রিয় করার আগে পৃথক পর্যালোচনা প্রয়োজন।",
              )}
            </p>
            <Alert issue={issue} />
            <button className="button primary full">
              {t("Save preview draft", "প্রিভিউ খসড়া সংরক্ষণ")}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function FleetOperations({
  section,
  category,
}: {
  section: string;
  category: FleetCategoryFilter;
}) {
  const state = useFleetOperations();
  if (category !== "all" && !state.categories.includes(category))
    return <NoRecords />;
  const key = section + "-" + category;
  switch (section) {
    case "onboarding":
      return <Onboarding />;
    case "vehicles":
    case "drivers":
      return (
        <Roster key={key} people={section === "drivers"} category={category} />
      );
    case "tracking":
      return <Tracking key={key} category={category} />;
    case "bookings":
    case "dispatch":
      return (
        <BookingBoard
          key={key}
          planning={section === "dispatch"}
          category={category}
        />
      );
    case "schedule":
    case "maintenance":
      return (
        <Schedule
          key={key}
          maintenance={section === "maintenance"}
          category={category}
        />
      );
    default:
      return <NoRecords />;
  }
}
