import { Link, useSearchParams } from "react-router";
import { useEffect, useRef, useState } from "react";
import { portal } from "../config";
import { useWorkspace } from "../components/shell";
import { Icon } from "../components/icon";
import { Badge, Empty, Modal, SectionTitle } from "../components/ui";
import { messages as previewMessages } from "../data/preview";
import { asRecords, initials } from "../lib/domain";
import type { PageData } from "../lib/types";
import { ConnectionState, PageIntro, Stats, Status, useRows } from "./common";
import { FleetCaseForm, useFleetAssistance } from "../fleet/assistance";
import { caseCategories } from "../fleet/assistance-data";

interface Message {
  id: string;
  from: string;
  body: string;
  time: string;
  internal?: boolean;
}
function ticketMessages(result: unknown, team: boolean): Message[] {
  return asRecords(result)
    .filter((message) => team || !message.internal_note)
    .map((message) => ({
      id: String(message.id),
      from: String(message.sender_type ?? "user"),
      body: String(message.body ?? ""),
      time:
        typeof message.created_at === "string"
          ? new Date(message.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "",
      internal: Boolean(message.internal_note),
    }));
}
export function SupportInbox({ data }: { data: PageData }) {
  const { t, language, preview, call, notify, refresh } = useWorkspace();
  const fleet = portal.id === "fleet";
  const fleetAssistance = useFleetAssistance();
  const [params] = useSearchParams();
  const requestedCase = fleet && preview ? params.get("case") : null;
  const genericRows = useRows(data);
  const rows =
    fleet && preview
      ? (fleetAssistance?.cases ?? []).map((item) => ({
          id: item.id,
          title: item.subject[language],
          status: item.status,
          subtitle: caseCategories[item.category][language],
          category: caseCategories[item.category][language],
          person: t("Fleet support", "ফ্লিট সহায়তা"),
          time: "",
        }))
      : genericRows;
  const [selected, setSelected] = useState(requestedCase ?? rows[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [compose, setCompose] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadedThread, setLoadedThread] = useState<{
    id: string;
    items: Message[];
  }>({ id: "", items: [] });
  const [caseForm, setCaseForm] = useState<"urgent" | "standard" | null>(
    fleet && preview && params.get("action") === "urgent" ? "urgent" : null,
  );
  const [createdTicket, setCreatedTicket] = useState("");
  const [access, setAccess] = useState(false);
  const [purpose, setPurpose] = useState("");
  const team = portal.id === "team";
  const current = rows.find((r) => r.id === selected);
  const activeSelection = useRef<symbol | null>(null);
  const prefix = team ? "/admin/support/tickets" : "/support/tickets";
  const sampleCase =
    fleet && preview
      ? fleetAssistance?.cases.find((item) => item.id === selected)
      : undefined;
  const thread = sampleCase
    ? sampleCase.messages.map((message, index): Message => ({
        id: sampleCase.id + "-" + index,
        from: message.from,
        body: message.body[language],
        time: "",
      }))
    : loadedThread.id === selected
      ? loadedThread.items
      : [];
  useEffect(() => {
    if (createdTicket && rows.some((row) => row.id === createdTicket)) {
      setSelected(createdTicket);
      setCreatedTicket("");
    } else if (
      !requestedCase &&
      !rows.some((row) => row.id === selected) &&
      rows.length
    ) {
      setSelected(rows[0].id);
    }
  }, [rows, selected, createdTicket, requestedCase]);
  useEffect(() => {
    const caseId = current?.id;
    const selection = Symbol();
    activeSelection.current = selection;
    setCompose("");
    setError("");
    if (!caseId) return;
    if (preview) {
      if (!fleet) setLoadedThread({ id: caseId, items: previewMessages });
      return;
    }
    setBusy(true);
    void call(`${prefix}/${caseId}/messages`)
      .then((result) => {
        if (activeSelection.current !== selection) return;
        setLoadedThread({ id: caseId, items: ticketMessages(result, team) });
      })
      .catch((e) => {
        if (activeSelection.current === selection)
          setError((e as Error).message);
      })
      .finally(() => {
        if (activeSelection.current === selection) setBusy(false);
      });
    return () => {
      activeSelection.current = null;
    };
  }, [current?.id, preview]);
  const send = async () => {
    if (!current || compose.trim().length < 1) return;
    const selection = activeSelection.current;
    setBusy(true);
    setError("");
    try {
      if (preview) {
        if (fleet && fleetAssistance)
          fleetAssistance.reply(current.id, compose.trim());
        else
          setLoadedThread((previous) => ({
            id: current.id,
            items: [
              ...(previous.id === current.id ? previous.items : []),
              {
                id: crypto.randomUUID(),
                from: team ? "agent" : "user",
                body: compose.trim(),
                time: "Preview",
                internal,
              },
            ],
          }));
        notify(
          t(
            "Preview message added. Nothing was sent to a real person.",
            "প্রিভিউ বার্তা যোগ হয়েছে। বাস্তব কাউকে পাঠানো হয়নি।",
          ),
        );
      } else {
        await call(`${prefix}/${current.id}/messages`, "POST", {
          body: compose.trim(),
          internal_note: team && internal,
        });
        if (activeSelection.current !== selection) return;
        setCompose("");
        const result = await call(`${prefix}/${current.id}/messages`);
        if (activeSelection.current !== selection) return;
        setLoadedThread({
          id: current.id,
          items: ticketMessages(result, team),
        });
        refresh();
      }
      setCompose("");
    } catch (e) {
      if (activeSelection.current === selection) setError((e as Error).message);
    } finally {
      if (activeSelection.current === selection) setBusy(false);
    }
  };
  const aiDraft = async () => {
    if (!current) return;
    setBusy(true);
    try {
      if (preview)
        setCompose(
          "Thank you for reaching out. I’m reviewing the details linked to your case and will help you understand the next step.",
        );
      else {
        const result = await call(
          `/admin/support/tickets/${current.id}/ai-draft`,
          "POST",
          {},
        );
        setCompose(String(result.draft ?? ""));
      }
      notify(
        t(
          "Draft only. Review and edit before sending.",
          "এটি খসড়া। পাঠানোর আগে যাচাই ও সম্পাদনা করুন।",
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const matchingRows = rows.filter((row) =>
    [row.title, row.person, row.id]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <SectionTitle
        title={
          fleet
            ? preview
              ? t("Fleet support cases", "ফ্লিট সহায়তার কেস")
              : t("Personal support", "ব্যক্তিগত সহায়তা")
            : t(
                team
                  ? "Every conversation is a chance to help."
                  : "A conversation makes things easier.",
                team
                  ? "প্রতিটি কথোপকথন সহায়তার সুযোগ।"
                  : "কথা বললেই অনেকটা সহজ হয়।",
              )
        }
        subtitle={
          fleet
            ? preview
              ? t(
                  "Review cases across this sample company.",
                  "নমুনা প্রতিষ্ঠানের কেসগুলো দেখুন।",
                )
              : t(
                  "Read your own support tickets and reply to the human support team.",
                  "আপনার ব্যক্তিগত টিকিট দেখুন এবং সহায়তা প্রতিনিধিকে উত্তর দিন।",
                )
            : t(
                team
                  ? "Case-focused support with a human touch."
                  : "Keep your questions and support conversations together.",
                team
                  ? "নির্দিষ্ট কেসের তথ্য নিয়ে আন্তরিক সহায়তা।"
                  : "আপনার প্রশ্ন ও সহায়তার কথোপকথন একসঙ্গে রাখুন।",
              )
        }
      />
      <ConnectionState data={data} />
      {fleet && (preview || data.connected) && (
        <div className="assistance-actions fleet-support-actions">
          <button
            className="button primary"
            onClick={() => setCaseForm("standard")}
          >
            <Icon name="plus" size={16} />
            {preview
              ? t("Open sample case", "নমুনা কেস খুলুন")
              : t("Open personal ticket", "ব্যক্তিগত টিকিট খুলুন")}
          </button>
          <button
            className="button secondary"
            onClick={() => setCaseForm("urgent")}
          >
            <Icon name="shield" size={16} />
            {preview
              ? t("Urgent human review", "জরুরি মানব পর্যালোচনা")
              : t(
                  "Contact safety support",
                  "নিরাপত্তা প্রতিনিধির সাথে যোগাযোগ",
                )}
          </button>
        </div>
      )}
      {fleet && !preview && (
        <p className="form-note">
          {t(
            "For immediate danger, contact local emergency services directly. Personal support tickets are handled asynchronously.",
            "তাৎক্ষণিক বিপদে সরাসরি স্থানীয় জরুরি সেবায় যোগাযোগ করুন। ব্যক্তিগত টিকিটের উত্তর পরে আসতে পারে।",
          )}
        </p>
      )}
      <div className={`inbox-layout ${team ? "inbox-with-context" : ""}`}>
        <section className="inbox-list panel">
          <div className="inbox-list-header">
            <h2>
              {t(
                team ? "Support inbox" : "Conversations",
                team ? "সহায়তা ইনবক্স" : "কথোপকথন",
              )}
              <Badge>{rows.length}</Badge>
            </h2>
            <label className="search-input">
              <Icon name="search" size={17} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Search conversations…", "কথোপকথন খুঁজুন…")}
                aria-label={t("Search conversations", "কথোপকথন খুঁজুন")}
              />
            </label>
          </div>
          <div className="inbox-threads">
            {matchingRows.map((r) => (
              <button
                className={`thread-preview ${selected === r.id ? "selected" : ""}`}
                onClick={() => setSelected(r.id)}
                key={r.id}
              >
                <span className="avatar">{initials(r.person)}</span>
                <span>
                  <span>
                    <strong>{r.person}</strong>
                    <small>{r.time}</small>
                  </span>
                  <b>{r.title}</b>
                  <span>
                    <small>{r.id.slice(0, 10)}</small>
                    <Status status={r.status} />
                  </span>
                </span>
              </button>
            ))}
            {!!rows.length && !matchingRows.length && (
              <Empty
                icon="search"
                title={t("No matching cases", "কোনো কেস পাওয়া যায়নি")}
                description={t(
                  "Try a case ID or a different subject.",
                  "কেস নম্বর বা অন্য বিষয় দিয়ে খুঁজুন।",
                )}
              />
            )}
            {rows.length === 0 && (
              <Empty
                icon="message"
                title={t("A quieter inbox", "আপনার ইনবক্স")}
                description={t(
                  "Your authorized conversations appear here.",
                  "আপনার অনুমোদিত কথোপকথন এখানে দেখা যাবে।",
                )}
              />
            )}
          </div>
          <div className="inbox-list-footer">
            <Icon name="lock" size={13} />
            {t(
              "Access stays within this workspace",
              "তথ্য এই ওয়ার্কস্পেসের মধ্যে সীমিত",
            )}
          </div>
        </section>
        <section className="conversation-panel panel">
          {current ? (
            <>
              <header className="conversation-header">
                <span className="avatar avatar-large">
                  {initials(current.person)}
                </span>
                <div>
                  <h2>{current.person}</h2>
                  <span>{current.title}</span>
                </div>
                <Status status={current.status} />
              </header>
              <div className="conversation-reference">
                <Icon name="briefcase" size={15} />
                <span>
                  {current.id} · {current.subtitle}
                </span>
                {team && (
                  <button
                    className="text-button"
                    onClick={() => setAccess(true)}
                  >
                    <Icon name="shield" size={14} />
                    {t("Case access", "কেসের অনুমতি")}
                  </button>
                )}
              </div>
              <div className="message-thread" aria-live="polite">
                <div className="conversation-day">
                  {t(
                    preview ? "SAMPLE CONVERSATION" : "CASE CONVERSATION",
                    preview ? "নমুনা কথোপকথন" : "কেসের কথোপকথন",
                  )}
                </div>
                {busy && thread.length === 0 && (
                  <div className="loading-line">
                    {t("Loading messages…", "বার্তা লোড হচ্ছে…")}
                  </div>
                )}
                {thread.map((m) => (
                  <div
                    key={m.id}
                    className={`message-bubble ${["agent", "admin", "master_admin"].includes(m.from) ? "from-agent" : "from-customer"} ${m.internal ? "internal-message" : ""}`}
                  >
                    {m.internal && (
                      <strong>
                        <Icon name="lock" size={12} />
                        {t("Internal note", "অভ্যন্তরীণ নোট")}
                      </strong>
                    )}
                    <p>{m.body}</p>
                    <small>
                      {m.time}
                      {["agent", "admin"].includes(m.from) && (
                        <Icon name="check" size={12} />
                      )}
                    </small>
                  </div>
                ))}
                {!busy && !thread.length && !error && (
                  <Empty
                    icon="message"
                    title={t(
                      "Start with a helpful message",
                      "সহায়ক বার্তা দিয়ে শুরু করুন",
                    )}
                    description={t(
                      "Messages are shown only for the selected case.",
                      "শুধু নির্বাচিত কেসের বার্তা দেখানো হয়।",
                    )}
                  />
                )}
              </div>
              <div className="composer">
                {sampleCase?.status === "resolved" && (
                  <button
                    className="button secondary"
                    onClick={() => fleetAssistance?.appeal(sampleCase.id)}
                  >
                    {t(
                      "Request sample decision review",
                      "নমুনা সিদ্ধান্ত পুনর্বিবেচনার অনুরোধ",
                    )}
                  </button>
                )}
                {error && (
                  <div className="notice error" role="alert">
                    {error}
                  </div>
                )}
                {team && (
                  <div className="composer-tools">
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => void aiDraft()}
                    >
                      <Icon name="sparkles" size={15} />
                      {t("Draft with AI", "এআই দিয়ে খসড়া")}
                    </button>
                    <label className="checkbox-inline">
                      <input
                        type="checkbox"
                        checked={internal}
                        onChange={(e) => setInternal(e.target.checked)}
                      />
                      {t("Internal note", "অভ্যন্তরীণ নোট")}
                    </label>
                    <span>
                      {t("Human review required", "মানুষের যাচাই প্রয়োজন")}
                    </span>
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send();
                  }}
                >
                  <textarea
                    disabled={busy || current.status === "closed"}
                    value={compose}
                    onChange={(e) => setCompose(e.target.value)}
                    placeholder={t(
                      "Write a thoughtful reply…",
                      "আপনার উত্তর লিখুন…",
                    )}
                    maxLength={4000}
                    aria-label={t("Your message", "আপনার বার্তা")}
                  />
                  <button
                    className="button primary"
                    disabled={
                      busy || !compose.trim() || current.status === "closed"
                    }
                  >
                    <Icon name="send" size={17} />
                    {t(
                      busy
                        ? "Sending…"
                        : preview
                          ? "Add preview reply"
                          : "Send reply",
                      busy
                        ? "পাঠানো হচ্ছে…"
                        : preview
                          ? "প্রিভিউ উত্তর দিন"
                          : "উত্তর পাঠান",
                    )}
                  </button>
                </form>
                <p>
                  {t(
                    preview
                      ? "Preview only · no real message will be delivered."
                      : "Replies are sent only after Ringdo confirms the selected case and your permission.",
                    preview
                      ? "শুধু প্রিভিউ · বাস্তবে কোনো বার্তা পৌঁছাবে না।"
                      : "নির্বাচিত কেস ও আপনার অনুমতি নিশ্চিত হলে উত্তর পাঠানো হবে।",
                  )}
                </p>
              </div>
            </>
          ) : (
            <Empty
              icon="message"
              title={t("Choose a conversation", "একটি কথোপকথন বেছে নিন")}
              description={t(
                "The details and messages will open here.",
                "বিবরণ ও বার্তাগুলো এখানে খুলবে।",
              )}
            />
          )}
        </section>
        {team && (
          <aside className="case-context panel">
            <div className="panel-heading">
              <h2>{t("Case context", "কেসের বিবরণ")}</h2>
              <Icon name="shield" size={17} />
            </div>
            {current ? (
              <>
                <div className="case-person">
                  <span className="avatar avatar-large">
                    {initials(current.person)}
                  </span>
                  <h3>{current.person}</h3>
                  <Badge tone="neutral">
                    {t("Case-linked requester", "কেস-সংযুক্ত আবেদনকারী")}
                  </Badge>
                </div>
                <dl className="context-fields">
                  <div>
                    <dt>{t("Reference", "নম্বর")}</dt>
                    <dd>{current.id.slice(0, 12)}</dd>
                  </div>
                  <div>
                    <dt>{t("Category", "বিভাগ")}</dt>
                    <dd>{current.category}</dd>
                  </div>
                  <div>
                    <dt>{t("Contact information", "যোগাযোগের তথ্য")}</dt>
                    <dd>
                      <Icon name="lock" size={12} />
                      {preview
                        ? "+880 17•• ••••64"
                        : t("Restricted", "সীমিত প্রবেশাধিকার")}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("Exact location", "সঠিক অবস্থান")}</dt>
                    <dd>
                      <Icon name="lock" size={12} />
                      {t("Separate access required", "আলাদা অনুমতি প্রয়োজন")}
                    </dd>
                  </div>
                </dl>
                <div className="context-privacy">
                  <Icon name="lock" size={20} />
                  <strong>
                    {t("Private by design", "গোপনীয়তা বজায় রাখুন")}
                  </strong>
                  <p>
                    {t(
                      "Assigned cases, a valid purpose and independent permission protect customer information.",
                      "দায়িত্বপ্রাপ্ত কেস, সঠিক উদ্দেশ্য ও আলাদা অনুমতি ক্রেতার তথ্য সুরক্ষিত রাখে।",
                    )}
                  </p>
                  <button
                    className="button secondary full"
                    onClick={() => setAccess(true)}
                  >
                    {t("View access requirements", "অনুমতির নিয়ম দেখুন")}
                  </button>
                </div>
              </>
            ) : (
              <Empty
                title={t("No case selected", "কেস নির্বাচন করা হয়নি")}
                description={t(
                  "Choose a case to see its permitted context.",
                  "অনুমোদিত বিবরণ দেখতে একটি কেস বেছে নিন।",
                )}
              />
            )}
          </aside>
        )}
      </div>
      {caseForm && (
        <FleetCaseForm
          urgent={caseForm === "urgent"}
          onClose={() => setCaseForm(null)}
          onCreated={(id) => {
            setQuery("");
            setCaseForm(null);
            if (preview) {
              setSelected(id);
              notify(
                t(
                  "Case saved in this preview.",
                  "কেসটি এই প্রিভিউতে সংরক্ষণ হয়েছে।",
                ),
              );
            } else {
              setCreatedTicket(id);
              refresh();
              notify(
                t("Personal ticket received", "ব্যক্তিগত টিকিট গৃহীত") +
                  " · " +
                  id,
              );
            }
          }}
        />
      )}
      {access && (
        <Modal
          title={t("Case-scoped access", "নির্দিষ্ট কেসে প্রবেশাধিকার")}
          onClose={() => setAccess(false)}
        >
          <div className="scope-box">
            <Icon name="shield" />
            <p>
              {t(
                "Private profile, location and buyer–seller conversations require an independent, time-limited grant and a recorded purpose. Your supervisor must authorize the relevant scope.",
                "ব্যক্তিগত প্রোফাইল, অবস্থান এবং ক্রেতা–বিক্রেতার কথোপকথন দেখতে সময়সীমাসহ আলাদা অনুমোদন ও উদ্দেশ্য দরকার। দায়িত্বপ্রাপ্ত সুপারভাইজার অনুমতি দেবেন।",
              )}
            </p>
          </div>
          <label className="field">
            <span>{t("Case access purpose", "কেস দেখার উদ্দেশ্য")}</span>
            <textarea
              value={purpose}
              minLength={12}
              maxLength={500}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </label>
          <button
            className="button secondary full"
            disabled={!preview || purpose.trim().length < 12}
            onClick={() => {
              notify(
                t(
                  "Preview purpose recorded. No private data access was granted.",
                  "প্রিভিউতে উদ্দেশ্য লেখা হয়েছে। ব্যক্তিগত তথ্যে প্রবেশাধিকার দেওয়া হয়নি।",
                ),
              );
              setAccess(false);
            }}
          >
            {t("Record preview purpose", "প্রিভিউ উদ্দেশ্য লিখুন")}
          </button>
        </Modal>
      )}
    </>
  );
}
export function TeamOverview({ data }: { data: PageData }) {
  const { t, href, preview } = useWorkspace();
  return (
    <>
      <PageIntro />
      <ConnectionState data={data} />
      <Stats
        items={[
          {
            label: ["Open cases", "চলমান কেস"],
            value: "12",
            note: ["4 assigned to you", "৪টি আপনার দায়িত্বে"],
            icon: "inbox",
            values: [6, 4, 5, 3, 4, 2, 3],
          },
          {
            label: ["Awaiting a reply", "উত্তরের অপেক্ষায়"],
            value: "3",
            note: ["Keep the conversation moving", "যোগাযোগ চালিয়ে যান"],
            icon: "message",
            values: [4, 3, 2, 3, 2, 1, 3],
          },
          {
            label: ["Resolved this week", "সপ্তাহে সমাধান"],
            value: "48",
            note: ["Sample team activity", "দলের নমুনা কার্যক্রম"],
            trend: "+16%",
            icon: "check-circle",
            values: [3, 4, 4, 5, 6, 7, 8],
          },
          {
            label: ["First response", "প্রথম উত্তর"],
            value: "4 min",
            note: ["Sample response time", "উত্তরের নমুনা সময়"],
            icon: "clock",
            values: [8, 7, 8, 6, 5, 6, 4],
          },
        ]}
      />
      <div className="team-welcome panel">
        <span className="team-art">
          <Icon name="headphones" size={68} />
          <i />
          <b />
        </span>
        <div>
          <Badge tone="purple">
            {t("A LITTLE CARE GOES A LONG WAY", "একটু যত্নেই অনেক পরিবর্তন")}
          </Badge>
          <h2>
            {t(
              "Behind every case is someone’s day.",
              "প্রতিটি কেসের পেছনে একজন মানুষের দিন।",
            )}
          </h2>
          <p>
            {t(
              "See the relevant context, listen carefully and help people move forward.",
              "প্রয়োজনীয় তথ্য দেখুন, মন দিয়ে শুনুন, সমাধানে এগিয়ে নিন।",
            )}
          </p>
          <Link to={href("/workspace/inbox")} className="button primary">
            {t("Go to support inbox", "সহায়তা ইনবক্সে যান")}
            <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
      <SupportInbox data={data} />
    </>
  );
}
