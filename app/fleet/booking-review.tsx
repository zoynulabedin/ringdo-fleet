import { useState, type FormEvent } from "react";
import { useWorkspace } from "../components/shell";
import {
  availableBookingActions,
  inventoryReconciled,
  issueMessages,
  reviewLabels,
  type Booking,
  type BookingAction,
  type BookingReview,
  type FleetChange,
  type FleetIssue,
  type TextPair,
} from "./operations-data";

const headings: Record<Booking["category"], TextPair> = {
  passenger: ["Passenger service record", "যাত্রীসেবার রেকর্ড"],
  delivery: [
    "Branch custody & delivery proof",
    "শাখার হেফাজত ও ডেলিভারি প্রমাণ",
  ],
  cargo: ["Cargo manifest & handover", "পণ্যের তালিকা ও হস্তান্তর"],
  moving: [
    "Moving inventory & scope changes",
    "বাসা বদলের তালিকা ও পরিধি পরিবর্তন",
  ],
};
const evidenceLabel: Record<BookingAction, TextPair> = {
  ride_pickup: [
    "Sample boarding confirmation reference",
    "যাত্রী ওঠার নমুনা নিশ্চিতকরণ নম্বর",
  ],
  ride_handoff: [
    "Sample drop-off confirmation reference",
    "যাত্রী নামার নমুনা নিশ্চিতকরণ নম্বর",
  ],
  delivery_pickup: [
    "Originating branch collection reference",
    "উৎস শাখার সংগ্রহের রেফারেন্স",
  ],
  delivery_receipt: [
    "Authorized recipient proof reference",
    "অনুমোদিত প্রাপকের প্রমাণের রেফারেন্স",
  ],
  delivery_return: [
    "Originating branch return receipt",
    "উৎস শাখায় ফেরতের রসিদের নম্বর",
  ],
  cargo_manifest: [
    "Pickup count and condition record",
    "পিকআপে পরিমাণ ও অবস্থার রেকর্ড",
  ],
  cargo_handover: [
    "Authorized recipient custody receipt",
    "অনুমোদিত প্রাপকের হেফাজত গ্রহণের রসিদ",
  ],
  moving_inventory: ["Survey and condition record", "জরিপ ও অবস্থার রেকর্ড"],
  moving_change: [
    "Requested change and affected work",
    "প্রস্তাবিত পরিবর্তন ও প্রভাবিত কাজ",
  ],
  moving_handover: [
    "Original inventory handover receipt",
    "মূল তালিকার হস্তান্তরের রসিদ",
  ],
};
interface ReviewProps {
  job: Booking;
  editable: boolean;
  apply: (change: FleetChange) => FleetIssue | undefined;
}
function ActionForm({
  job,
  apply,
  choices,
}: { choices: BookingAction[] } & Omit<ReviewProps, "editable">) {
  const { t, notify } = useWorkspace();
  const [action, setAction] = useState<BookingAction>(choices[0]);
  const [error, setError] = useState<FleetIssue>();
  const inventory =
    action === "cargo_manifest" || action === "moving_inventory";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const entry: BookingReview = {
      action,
      reference: String(fields.get("reference") ?? ""),
    };
    if (inventory) {
      entry.cartonsOrCrates = Number(fields.get("units"));
      entry.condition = fields.get("condition") as BookingReview["condition"];
      if (action === "moving_inventory")
        entry.cabinets = Number(fields.get("cabinets"));
    }
    const issue = apply({
      type: "review",
      bookingId: job.id,
      entry,
      reviewed: fields.has("reviewed"),
      expectedReviews: job.reviews?.length ?? 0,
    });
    if (issue) {
      setError(issue);
      return;
    }
    notify(
      t(
        "Preview service record updated.",
        "প্রিভিউ সেবার রেকর্ড হালনাগাদ হয়েছে।",
      ),
    );
  }
  return (
    <form className="fleet-op-form" onSubmit={submit}>
      <label className="field">
        <span>{t("Review step", "পর্যালোচনার ধাপ")}</span>
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value as BookingAction);
            setError(undefined);
          }}
        >
          {choices.map((key) => (
            <option key={key} value={key}>
              {t(reviewLabels[key][0], reviewLabels[key][1])}
            </option>
          ))}
        </select>
      </label>
      <div key={action}>
        {action === "moving_change" && (
          <p className="form-note">
            {t(
              "Proposed changes await separate approval. The original scope and confirmed quote stay in effect.",
              "প্রস্তাবিত পরিবর্তনে পৃথক অনুমোদন প্রয়োজন। মূল পরিধি ও নিশ্চিত দরপত্র বহাল থাকে।",
            )}
          </p>
        )}
        {inventory && job.declared && (
          <>
            <label className="field">
              <span>
                {action === "cargo_manifest"
                  ? t("Crates counted", "গণনাকৃত ক্রেট")
                  : t("Cartons counted", "গণনাকৃত কার্টন")}{" "}
                · {t("declared", "ঘোষিত")} {job.declared.cartonsOrCrates}
              </span>
              <input type="number" required name="units" min="0" step="1" />
            </label>
            {action === "moving_inventory" && (
              <label className="field">
                <span>
                  {t("Cabinets counted", "গণনাকৃত আলমারি")} ·{" "}
                  {t("declared", "ঘোষিত")} {job.declared.cabinets}
                </span>
                <input
                  type="number"
                  required
                  name="cabinets"
                  min="0"
                  step="1"
                />
              </label>
            )}
            <label className="field">
              <span>{t("Recorded condition", "নথিভুক্ত অবস্থা")}</span>
              <select name="condition" defaultValue="" required>
                <option value="">
                  {t("Select condition", "অবস্থা বাছুন")}
                </option>
                <option value="clear">
                  {t(
                    "Matches recorded condition",
                    "নথিভুক্ত অবস্থার সাথে মেলে",
                  )}
                </option>
                <option value="exception">
                  {t("Damage or condition exception", "ক্ষতি বা অবস্থার অমিল")}
                </option>
              </select>
            </label>
          </>
        )}
        <label className="field">
          <span>{t(...evidenceLabel[action])}</span>
          <input name="reference" minLength={3} maxLength={160} required />
        </label>
        <label className="fleet-review-confirm">
          <input type="checkbox" name="reviewed" required />
          {t(
            "I reviewed the sample record for this step.",
            "এই ধাপের নমুনা রেকর্ড পর্যালোচনা করেছি।",
          )}
        </label>
      </div>
      {error && (
        <p role="alert" className="fleet-form-error">
          {t(issueMessages[error][0], issueMessages[error][1])}
        </p>
      )}
      <button className="button primary full">
        {action === "moving_change"
          ? t("Save change request draft", "পরিবর্তন অনুরোধের খসড়া সংরক্ষণ")
          : t("Record preview review", "প্রিভিউ পর্যালোচনা সংরক্ষণ")}
      </button>
    </form>
  );
}
export function BookingReviewPanel({ job, editable, apply }: ReviewProps) {
  const { t } = useWorkspace();
  const choices = availableBookingActions(job);
  const history = job.reviews ?? [];
  let message = "";
  if (job.phase === "offered")
    message = t(
      "Branch readiness and authorized offer acceptance are pending.",
      "শাখার প্রস্তুতি ও অনুমোদিত প্রস্তাব গ্রহণ অপেক্ষমাণ।",
    );
  else if (job.phase === "handover_review")
    message = t(
      "Service handover is awaiting independent closure. Settlement is reviewed separately.",
      "সেবা হস্তান্তরের স্বতন্ত্র চূড়ান্তকরণ বাকি। আর্থিক নিষ্পত্তি আলাদাভাবে পর্যালোচনা করা হয়।",
    );
  else if (!job.assignment)
    message = t(
      "Plan the required resources before recording service milestones.",
      "সেবার ধাপ নথিভুক্ত করার আগে প্রয়োজনীয় রিসোর্স বরাদ্দ করুন।",
    );
  return (
    <section className="fleet-booking-review">
      <h3>{t(...headings[job.category])}</h3>
      {history.length > 0 && (
        <ol className="fleet-review-history">
          {history.map((entry, index) => (
            <li key={index}>
              <strong>
                {t(
                  reviewLabels[entry.action][0],
                  reviewLabels[entry.action][1],
                )}
              </strong>
              <small>{entry.reference}</small>
              {(entry.action === "cargo_manifest" ||
                entry.action === "moving_inventory") && (
                <small>
                  {entry.cartonsOrCrates} / {job.declared?.cartonsOrCrates}{" "}
                  {job.category === "cargo"
                    ? t("crates", "ক্রেট")
                    : t("cartons", "কার্টন")}
                  {typeof entry.cabinets === "number" &&
                    " · " +
                      entry.cabinets +
                      " / " +
                      job.declared?.cabinets +
                      " " +
                      t("cabinets", "আলমারি")}{" "}
                  ·{" "}
                  {inventoryReconciled(job, entry)
                    ? t("Reconciled", "মিলেছে")
                    : t(
                        "Discrepancy · recheck required",
                        "অমিল · পুনরায় যাচাই প্রয়োজন",
                      )}
                </small>
              )}
              {entry.action === "moving_change" && (
                <small>
                  {t("Draft · approval pending", "খসড়া · অনুমোদন বাকি")}
                </small>
              )}
            </li>
          ))}
        </ol>
      )}
      {message && <p className="form-note">{message}</p>}
      {editable && choices.length > 0 && (
        <ActionForm
          key={job.id + "-" + history.length}
          job={job}
          apply={apply}
          choices={choices}
        />
      )}
    </section>
  );
}
