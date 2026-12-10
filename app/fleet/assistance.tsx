import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useWorkspace } from "../components/shell";
import { Badge, Empty, Modal, SectionTitle } from "../components/ui";
import { Icon } from "../components/icon";
import { label } from "../portal";
import {
  alertCategories,
  alertPath,
  caseCategories,
  initialCases,
  visibleFleetAlerts,
  inboxAlerts,
  workspaceAlerts,
  type AssistanceWorkspace,
  type CaseCategory,
  type FleetAlert,
  type SampleCase,
} from "./assistance-data";

interface FleetAssistance {
  alerts: FleetAlert[];
  allowedSections: readonly string[];
  read: Set<string>;
  markRead: (id: string) => void;
  showRoutine: boolean;
  setShowRoutine: (show: boolean) => void;
  cases: SampleCase[];
  addCase: (category: CaseCategory, title: string, body: string) => string;
  reply: (id: string, body: string) => void;
  appeal: (id: string) => void;
}
const Context = createContext<FleetAssistance | null>(null);
export const useFleetAssistance = () => useContext(Context);

type ProviderProps = {
  workspaceId: AssistanceWorkspace;
  children: ReactNode;
  allowedSections?: readonly string[];
};
export function NotificationsProvider(props: ProviderProps) {
  return <WorkspaceNotifications key={props.workspaceId} {...props} />;
}
function WorkspaceNotifications({
  workspaceId,
  allowedSections = ["support"],
  children,
}: ProviderProps) {
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const [showRoutine, setShowRoutine] = useState(true);
  const [cases, setCases] = useState(() => initialCases(workspaceId));
  const alerts = visibleFleetAlerts(
    workspaceAlerts(workspaceId),
    allowedSections,
  );
  function addCase(category: CaseCategory, title: string, body: string) {
    const id =
      (workspaceId === "dhaka" ? "DHK" : "GAZ") +
      "-S-" +
      crypto.randomUUID().slice(0, 8);
    setCases((previous) => [
      {
        id,
        category,
        subject: label(title, title),
        status: "open",
        messages: [{ from: "user", body: label(body, body) }],
      },
      ...previous,
    ]);
    return id;
  }
  function reply(id: string, body: string) {
    setCases((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              messages: [
                ...item.messages,
                { from: "user", body: label(body, body) },
              ],
            }
          : item,
      ),
    );
  }
  function appeal(id: string) {
    setCases((previous) =>
      previous.map((item) =>
        item.id === id && item.status === "resolved"
          ? {
              ...item,
              status: "open",
              messages: [
                ...item.messages,
                {
                  from: "user",
                  body: label(
                    "A human review of the sample case decision was requested.",
                    "নমুনা কেসের সিদ্ধান্ত একজন প্রতিনিধির পুনর্বিবেচনার অনুরোধ করা হয়েছে।",
                  ),
                },
              ],
            }
          : item,
      ),
    );
  }
  return (
    <Context.Provider
      value={{
        alerts,
        allowedSections,
        read,
        markRead: (id) => setRead((previous) => new Set(previous).add(id)),
        showRoutine,
        setShowRoutine,
        cases,
        addCase,
        reply,
        appeal,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useUnreadFleetNotifications() {
  const state = useFleetAssistance();
  return state
    ? inboxAlerts(state.alerts, state.read, state.showRoutine, true).length
    : 0;
}

export function FleetNotifications() {
  const { t, language, href } = useWorkspace();
  const state = useFleetAssistance();
  const [unreadOnly, setUnreadOnly] = useState(false);
  if (!state) return null;
  const visible = inboxAlerts(
    state.alerts,
    state.read,
    state.showRoutine,
    unreadOnly,
  );
  return (
    <>
      <SectionTitle
        title={t("Notification inbox", "বিজ্ঞপ্তির ইনবক্স")}
        subtitle={t(
          "Review safety alerts, dispatch reminders and case updates for this workspace.",
          "এই ওয়ার্কস্পেসের নিরাপত্তা, ডিসপ্যাচ ও কেসের খবর দেখুন।",
        )}
      />
      <section className="panel assistance-panel">
        <div className="assistance-filters">
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(event) => setUnreadOnly(event.target.checked)}
            />
            {t("Unread only", "শুধু অপঠিত")}
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={state.showRoutine}
              onChange={(event) => state.setShowRoutine(event.target.checked)}
            />
            {t("Include routine updates", "সাধারণ বিজ্ঞপ্তি দেখান")}
          </label>
        </div>
        {visible.map((alert) => {
          const path = alertPath(alert, state.allowedSections);
          const read = state.read.has(alert.id);
          return (
            <article key={alert.id} className="fleet-notification">
              <span className="stat-icon">
                <Icon
                  name={
                    alert.category === "safety"
                      ? "shield"
                      : alert.category === "support"
                        ? "message"
                        : "route"
                  }
                />
              </span>
              <div>
                <div className="assistance-badges">
                  <span>{alertCategories[alert.category][language]}</span>
                  {alert.priority === "urgent" && (
                    <Badge tone="red">{t("Urgent", "জরুরি")}</Badge>
                  )}
                  <Badge tone={alert.expired || read ? "neutral" : "blue"}>
                    {alert.expired
                      ? t("Expired", "মেয়াদ শেষ")
                      : read
                        ? t("Read", "পঠিত")
                        : t("Unread", "অপঠিত")}
                  </Badge>
                </div>
                <h3>{alert.title[language]}</h3>
                <p>{alert.detail[language]}</p>
                <div className="assistance-actions">
                  {path && (
                    <Link className="text-button" to={href(path)}>
                      {alert.category === "safety"
                        ? t("Request human review", "মানব পর্যালোচনার অনুরোধ")
                        : t("View case", "কেস দেখুন")}
                      <Icon name="arrow" size={15} />
                    </Link>
                  )}
                  {!alert.expired && !read && (
                    <button
                      className="text-button"
                      onClick={() => state.markRead(alert.id)}
                    >
                      {t("Mark as read", "পঠিত চিহ্নিত করুন")}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {!visible.length && (
          <Empty
            icon="bell"
            title={t("No matching alerts", "সংশ্লিষ্ট বিজ্ঞপ্তি নেই")}
            description={t(
              "Change your inbox filters to see other updates.",
              "অন্য বিজ্ঞপ্তি দেখতে ফিল্টার বদলান।",
            )}
          />
        )}
      </section>
    </>
  );
}

export function FleetCaseForm({
  urgent,
  onClose,
  onCreated,
}: {
  urgent: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { t, language, preview, call } = useWorkspace();
  const state = useFleetAssistance();
  const [category, setCategory] = useState(
    urgent ? "safety" : preview ? "complaint" : "general",
  );
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const categories = preview
    ? caseCategories
    : {
        general: label("General support", "সাধারণ সহায়তা"),
        account: label("My account", "আমার অ্যাকাউন্ট"),
        booking: label("My booking", "আমার বুকিং"),
        payment: label("Payment question", "পেমেন্ট বিষয়ে প্রশ্ন"),
        refund: label("Refund question", "অর্থ ফেরত বিষয়ে প্রশ্ন"),
        safety: label("Safety concern", "নিরাপত্তা সংক্রান্ত বিষয়"),
        technical: label("Technical problem", "প্রযুক্তিগত সমস্যা"),
      };
  const valid = subject.trim().length >= 3 && !!body.trim();
  const title = urgent
    ? t("Safety support", "নিরাপত্তা সহায়তা")
    : preview
      ? t("Open a sample case", "নমুনা কেস খুলুন")
      : t("Open a personal ticket", "ব্যক্তিগত টিকিট খুলুন");
  return (
    <Modal title={title} onClose={onClose} dismissible={!busy}>
      <form
        className="fleet-case-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy || !valid) return;
          if (preview) {
            if (state && category in caseCategories)
              onCreated(
                state.addCase(
                  category as CaseCategory,
                  subject.trim(),
                  body.trim(),
                ),
              );
            return;
          }
          setBusy(true);
          setError("");
          try {
            const result = await call("/support/tickets", "POST", {
              category,
              subject: subject.trim(),
              body: body.trim(),
              ai_consent: false,
            });
            if (typeof result.id !== "string" || !result.id)
              throw new Error(
                t(
                  "Check your ticket list for the result.",
                  "ফলাফল জানতে টিকিটের তালিকা দেখুন।",
                ),
              );
            onCreated(result.id);
          } catch (failure) {
            setError((failure as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {category === "safety" && (
          <p>
            {t(
              "For immediate danger contact local emergency services directly.",
              "তাৎক্ষণিক বিপদে সরাসরি স্থানীয় জরুরি সেবায় যোগাযোগ করুন।",
            )}
          </p>
        )}
        <p>
          {preview
            ? t(
                "Use sample details. This case stays in your preview.",
                "নমুনা তথ্য ব্যবহার করুন। কেসটি এই প্রিভিউতে থাকবে।",
              )
            : t(
                "Send a personal ticket to Ringdo support for human review. Replies arrive in your inbox.",
                "মানব পর্যালোচনার জন্য রিংডো সহায়তায় ব্যক্তিগত টিকিট পাঠান। উত্তর আপনার ইনবক্সে আসবে।",
              )}
        </p>
        <label className="field">
          <span>{t("Case type", "কেসের ধরন")}</span>
          <select
            value={category}
            disabled={urgent || busy}
            onChange={(event) => setCategory(event.target.value)}
          >
            {Object.entries(categories).map(([key, value]) => (
              <option key={key} value={key}>
                {value[language]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t("Subject", "বিষয়")}</span>
          <input
            required
            value={subject}
            disabled={busy}
            minLength={3}
            maxLength={160}
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>
        <label className="field">
          <span>{t("Details for the reviewer", "পর্যালোচকের জন্য বিবরণ")}</span>
          <textarea
            required
            value={body}
            disabled={busy}
            maxLength={4000}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <button className="button primary" disabled={busy || !valid}>
          {busy
            ? t("Sending…", "পাঠানো হচ্ছে…")
            : preview
              ? t("Save sample case", "নমুনা কেস সংরক্ষণ")
              : t("Send personal ticket", "ব্যক্তিগত টিকিট পাঠান")}
        </button>
      </form>
    </Modal>
  );
}
