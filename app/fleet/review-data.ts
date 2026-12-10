import { label, type Label } from "../portal";
import type {
  FleetCategory,
  FleetCategoryFilter,
  FleetWorkspaceId,
} from "./operations-data";

// Historical sample statements are in BDT minor units. Commission and compensation
// come from each statement. No tariff or payout rate is calculated here.
export interface SampleStatement {
  reference: string;
  workspace: FleetWorkspaceId;
  category: FleetCategory;
  date: string;
  vehicle: string;
  worker: string;
  gross: number;
  commission: number;
  passThrough: number;
  directTip: number;
  companyReceipt: number | null;
  compensation: number;
  wagesPaid: number;
  wageBasis: Label;
  expense: {
    kind: Label;
    amount: number;
    payer: "company" | "worker";
    reimbursed: boolean;
  };
  depreciation: number | null;
  interestPaid: number;
  principalPaid: number;
  loadedKm: number;
  emptyKm: number | null;
}

const fuel = label("Fuel", "জ্বালানি");
const inspection = label("Vehicle inspection", "গাড়ি পরিদর্শন");
const perJob = label("Per completed job", "সম্পন্ন কাজপ্রতি");
const shift = label("Shift agreement", "শিফট চুক্তি");

const historicalStatements: SampleStatement[] = [
  {
    workspace: "dhaka",
    category: "passenger",
    reference: "DHK-H81",
    date: "2026-12-09",
    vehicle: "DHK-V01",
    worker: "DHK-D01",
    gross: 145_000,
    commission: 14_000,
    passThrough: 5_000,
    directTip: 6_000,
    companyReceipt: 120_000,
    compensation: 36_000,
    wagesPaid: 36_000,
    wageBasis: perJob,
    expense: {
      kind: fuel,
      amount: 21_000,
      payer: "company",
      reimbursed: false,
    },
    depreciation: 9_000,
    interestPaid: 1_500,
    principalPaid: 12_000,
    loadedKm: 29,
    emptyKm: 6,
  },
  {
    workspace: "dhaka",
    category: "delivery",
    reference: "DHK-H82",
    date: "2026-12-09",
    vehicle: "DHK-V02",
    worker: "DHK-D02",
    gross: 49_000,
    commission: 4_000,
    passThrough: 0,
    directTip: 5_000,
    companyReceipt: 40_000,
    compensation: 18_000,
    wagesPaid: 0,
    wageBasis: perJob,
    expense: { kind: fuel, amount: 6_000, payer: "worker", reimbursed: false },
    depreciation: 2_000,
    interestPaid: 0,
    principalPaid: 0,
    loadedKm: 11,
    emptyKm: 0,
  },
  {
    workspace: "dhaka",
    category: "cargo",
    reference: "DHK-H83",
    date: "2026-12-08",
    vehicle: "DHK-V03",
    worker: "DHK-D03",
    gross: 896_000,
    commission: 80_000,
    passThrough: 96_000,
    directTip: 0,
    companyReceipt: null,
    compensation: 190_000,
    wagesPaid: 95_000,
    wageBasis: shift,
    expense: { kind: fuel, amount: 135_000, payer: "worker", reimbursed: true },
    depreciation: 60_000,
    interestPaid: 8_000,
    principalPaid: 42_000,
    loadedKm: 93,
    emptyKm: null,
  },
  {
    workspace: "dhaka",
    category: "moving",
    reference: "DHK-H84",
    date: "2026-12-07",
    vehicle: "DHK-V03",
    worker: "DHK-D03",
    gross: 580_000,
    commission: 50_000,
    passThrough: 80_000,
    directTip: 0,
    companyReceipt: 0,
    compensation: 150_000,
    wagesPaid: 150_000,
    wageBasis: shift,
    expense: {
      kind: inspection,
      amount: 15_000,
      payer: "company",
      reimbursed: false,
    },
    depreciation: null,
    interestPaid: 0,
    principalPaid: 0,
    loadedKm: 22,
    emptyKm: 4,
  },
  {
    workspace: "gazipur",
    category: "delivery",
    reference: "GZP-H51",
    date: "2026-12-08",
    vehicle: "GZP-V02",
    worker: "GZP-D02",
    gross: 52_000,
    commission: 4_000,
    passThrough: 0,
    directTip: 8_000,
    companyReceipt: 40_000,
    compensation: 21_000,
    wagesPaid: 21_000,
    wageBasis: perJob,
    expense: { kind: fuel, amount: 8_000, payer: "company", reimbursed: false },
    depreciation: 2_500,
    interestPaid: 0,
    principalPaid: 0,
    loadedKm: 14,
    emptyKm: 2,
  },
  {
    workspace: "gazipur",
    category: "cargo",
    reference: "GZP-H52",
    date: "2026-12-07",
    vehicle: "GZP-V03",
    worker: "GZP-D03",
    gross: 650_000,
    commission: 60_000,
    passThrough: 50_000,
    directTip: 0,
    companyReceipt: 0,
    compensation: 135_000,
    wagesPaid: 0,
    wageBasis: shift,
    expense: {
      kind: fuel,
      amount: 88_000,
      payer: "company",
      reimbursed: false,
    },
    depreciation: 40_000,
    interestPaid: 5_000,
    principalPaid: 20_000,
    loadedKm: 72,
    emptyKm: 18,
  },
];

export function statementsFor(
  workspace: FleetWorkspaceId,
  category: FleetCategoryFilter,
) {
  return historicalStatements.filter(
    (row) =>
      row.workspace === workspace &&
      (category === "all" || row.category === category),
  );
}

export function companyEarned(row: SampleStatement) {
  return row.gross - row.commission - row.passThrough - row.directTip;
}

export function expenseCash(row: SampleStatement) {
  return row.expense.payer === "company" || row.expense.reimbursed
    ? row.expense.amount
    : 0;
}

export function economicResult(row: SampleStatement) {
  if (row.depreciation === null) return null;
  return (
    companyEarned(row) -
    row.compensation -
    row.expense.amount -
    row.depreciation -
    row.interestPaid
  );
}

export function cashMovement(row: SampleStatement) {
  if (row.companyReceipt === null) return null;
  return (
    row.companyReceipt -
    row.wagesPaid -
    expenseCash(row) -
    row.principalPaid -
    row.interestPaid
  );
}

export function total(
  rows: SampleStatement[],
  read: (row: SampleStatement) => number | null,
) {
  if (rows.length === 0) return null;
  let result = 0;
  for (const row of rows) {
    const value = read(row);
    if (value === null) return null;
    result += value;
  }
  return result;
}

export function settlementState(row: SampleStatement) {
  if (row.companyReceipt === null) return "unmatched";
  return row.companyReceipt === companyEarned(row) ? "matched" : "outstanding";
}

export const measures = {
  gross: {
    name: label("Gross booking value", "বুকিংয়ের মোট মূল্য"),
    read: (r: SampleStatement) => r.gross,
  },
  commission: {
    name: label("Recorded commission", "নথিভুক্ত কমিশন"),
    read: (r: SampleStatement) => r.commission,
  },
  passThrough: {
    name: label("Pass-through paid directly", "সরাসরি পরিশোধিত আনুষঙ্গিক খরচ"),
    read: (r: SampleStatement) => r.passThrough,
  },
  directTip: {
    name: label("Tip received by worker", "কর্মীর প্রাপ্ত বকশিশ"),
    read: (r: SampleStatement) => r.directTip,
  },
  earned: {
    name: label("Company earnings", "প্রতিষ্ঠানের অর্জিত আয়"),
    read: companyEarned,
  },
  received: {
    name: label("Confirmed company receipts", "প্রতিষ্ঠানের নিশ্চিত প্রাপ্তি"),
    read: (r: SampleStatement) => r.companyReceipt,
  },
  compensation: {
    name: label("Worker entitlement", "কর্মীর প্রাপ্য মজুরি"),
    read: (r: SampleStatement) => r.compensation,
  },
  wagesPaid: {
    name: label("Confirmed wage payments", "নিশ্চিত মজুরি প্রদান"),
    read: (r: SampleStatement) => r.wagesPaid,
  },
  wagesDue: {
    name: label("Outstanding wages", "বকেয়া মজুরি"),
    read: (r: SampleStatement) => r.compensation - r.wagesPaid,
  },
  cost: {
    name: label("Operating expense", "পরিচালন ব্যয়"),
    read: (r: SampleStatement) => r.expense.amount,
  },
  cashCost: {
    name: label("Expense paid by company", "প্রতিষ্ঠানের পরিশোধিত ব্যয়"),
    read: expenseCash,
  },
  reimbursement: {
    name: label("Reimbursement due", "কর্মীর ফেরতযোগ্য খরচ"),
    read: (r: SampleStatement) => r.expense.amount - expenseCash(r),
  },
  depreciation: {
    name: label("Economic depreciation", "অর্থনৈতিক অবচয়"),
    read: (r: SampleStatement) => r.depreciation,
  },
  interest: {
    name: label("Interest paid", "পরিশোধিত সুদ"),
    read: (r: SampleStatement) => r.interestPaid,
  },
  principal: {
    name: label("Principal repaid", "মূলধন পরিশোধ"),
    read: (r: SampleStatement) => r.principalPaid,
  },
  result: {
    name: label("Economic profit / loss", "অর্থনৈতিক লাভ / ক্ষতি"),
    read: economicResult,
  },
  cash: {
    name: label("Net cash movement", "নিট নগদ প্রবাহ"),
    read: cashMovement,
  },
} as const;

export type Measure = keyof typeof measures;
export type FinancialSection =
  "expenses" | "settlements" | "payroll" | "accounting" | "reports";

interface StatementView {
  title: Label;
  description: Label;
  summary: Measure[];
  columns: Measure[];
  detail: Measure[];
}

export const statementViews: Record<FinancialSection, StatementView> = {
  expenses: {
    title: label("Fuel & operating expenses", "জ্বালানি ও পরিচালন ব্যয়"),
    description: label(
      "Trace each sample vehicle expense to its payer and reimbursement record.",
      "প্রতিটি নমুনা গাড়ির খরচ, পরিশোধকারী ও খরচ ফেরতের রেকর্ড দেখুন।",
    ),
    summary: ["cost", "cashCost", "reimbursement"],
    columns: ["cost", "reimbursement"],
    detail: ["cost", "cashCost", "reimbursement"],
  },
  settlements: {
    title: label("Revenue & settlement", "রাজস্ব ও নিষ্পত্তি"),
    description: label(
      "Compare historical booking statements with the company's recorded receipts.",
      "আগের বুকিং বিবরণীর সঙ্গে প্রতিষ্ঠানের প্রাপ্তি মিলিয়ে দেখুন।",
    ),
    summary: ["gross", "earned", "received"],
    columns: ["earned", "received"],
    detail: [
      "gross",
      "commission",
      "passThrough",
      "directTip",
      "earned",
      "received",
    ],
  },
  payroll: {
    title: label("Private payroll", "ব্যক্তিগত বেতন তালিকা"),
    description: label(
      "Review each worker’s agreed earnings, recorded payment and outstanding balance.",
      "প্রতিটি কর্মীর চুক্তিভিত্তিক মজুরি, পরিশোধ ও বকেয়া দেখুন।",
    ),
    summary: ["compensation", "wagesPaid", "wagesDue"],
    columns: ["compensation", "wagesDue"],
    detail: ["compensation", "wagesPaid", "wagesDue", "directTip"],
  },
  accounting: {
    title: label("Accounting & profitability", "হিসাব ও লাভ-ক্ষতি"),
    description: label(
      "Compare economic results with cash movements for the selected sample jobs.",
      "নির্বাচিত নমুনা কাজের অর্থনৈতিক ফলাফল ও নগদ প্রবাহ তুলনা করুন।",
    ),
    summary: ["earned", "result", "cash"],
    columns: ["result", "cash"],
    detail: [
      "earned",
      "compensation",
      "cost",
      "depreciation",
      "interest",
      "result",
      "received",
      "wagesPaid",
      "cashCost",
      "principal",
      "cash",
    ],
  },
  reports: {
    title: label("Fleet performance reports", "ফ্লিটের কার্যক্রম প্রতিবেদন"),
    description: label(
      "Review completed jobs, vehicle use and company returns in the selected scope.",
      "নির্বাচিত পরিসরে সম্পন্ন কাজ, গাড়ির ব্যবহার ও প্রতিষ্ঠানের আর্থিক ফলাফল দেখুন।",
    ),
    summary: ["earned", "cost", "result"],
    columns: ["earned", "result"],
    detail: ["gross", "earned", "received", "cost", "result", "cash"],
  },
};
