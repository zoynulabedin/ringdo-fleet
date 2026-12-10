import {
  categoryLabels,
  sampleCompanies,
  type Category,
  type PreviewCompany,
} from "./navigation";

export type FleetCategory = Category;
export type FleetCategoryFilter = FleetCategory | "all";
export type FleetWorkspaceId = PreviewCompany;
export type TextPair = readonly [string, string];
export function categoryName(category: FleetCategory): TextPair {
  const { en, bn } = categoryLabels[category];
  return [en, bn];
}
export const sampleDay = "2026-12-10";
export const snapshotTime = sampleDay + "T09:15";
export const marketZone = "Asia/Dhaka";

export interface Capacity {
  unit: "seats" | "kg";
  value: number;
}
export interface Vehicle {
  id: string;
  name: string;
  kind: TextPair;
  categories: FleetCategory[];
  eligible: boolean;
  held: boolean;
  capacity: Capacity | null;
  rightToUse: "owned" | "leased" | "review";
}
export interface Driver {
  id: string;
  name: string;
  categories: FleetCategory[];
  role: "driver" | "crew";
  consented: boolean;
  eligible: boolean;
  vehicleIds: string[];
}
export interface TimeWindow {
  start: string;
  end: string;
}
export interface Assignment {
  vehicleId: string;
  driverId: string;
  crewIds: string[];
  equipmentIds: string[];
}
export const reviewLabels = {
  ride_pickup: ["Review passenger pickup", "যাত্রী পিকআপ পর্যালোচনা"],
  ride_handoff: ["Review passenger drop-off", "যাত্রী নামানো পর্যালোচনা"],
  delivery_pickup: [
    "Review originating branch pickup",
    "উৎস শাখায় পিকআপ পর্যালোচনা",
  ],
  delivery_receipt: [
    "Review recipient handover",
    "প্রাপকের কাছে হস্তান্তর পর্যালোচনা",
  ],
  delivery_return: [
    "Review return to originating branch",
    "উৎস শাখায় ফেরত পর্যালোচনা",
  ],
  cargo_manifest: [
    "Reconcile pickup manifest",
    "পিকআপে মালামালের তালিকা মেলান",
  ],
  cargo_handover: ["Review cargo handover", "পণ্য হস্তান্তর পর্যালোচনা"],
  moving_inventory: ["Reconcile moving inventory", "বাসা বদলের তালিকা মেলান"],
  moving_change: ["Draft scope change", "পরিধি পরিবর্তনের খসড়া"],
  moving_handover: [
    "Review original inventory handover",
    "মূল তালিকার হস্তান্তর পর্যালোচনা",
  ],
} as const;
export type BookingAction = keyof typeof reviewLabels;
export interface BookingReview {
  action: BookingAction;
  reference: string;
  cartonsOrCrates?: number;
  cabinets?: number;
  condition?: "clear" | "exception";
}
export interface Booking extends TimeWindow {
  id: string;
  title: string;
  titleBn: string;
  category: FleetCategory;
  from: string;
  to: string;
  phase: "accepted" | "offered" | "in_service" | "handover_review";
  assignment?: Assignment;
  crewIds: string[];
  equipmentIds: string[];
  brief: TextPair;
  requiredCapacity: Capacity;
  milestone: TextPair;
  reviews?: BookingReview[];
  declared?: { cartonsOrCrates: number; cabinets?: number };
}
export interface PlannedWindow extends TimeWindow {
  id: string;
  resourceId: string;
  note: string;
  noteBn?: string;
}
export interface Observation {
  bookingId: string;
  place: string;
  at: string;
  status: "observed" | "stale";
  x: number;
  y: number;
  accuracyM: number;
}
export interface FleetOperationsState {
  workspaceId: FleetWorkspaceId;
  categories: readonly FleetCategory[];
  vehicles: Vehicle[];
  drivers: Driver[];
  bookings: Booking[];
  maintenance: PlannedWindow[];
  unavailability: PlannedWindow[];
  shifts: (PlannedWindow & { consentedCategories?: FleetCategory[] })[];
  equipment: {
    id: string;
    name: TextPair;
    categories: FleetCategory[];
    window: TimeWindow;
  }[];
  observations: Observation[];
  application: {
    model: "company" | "owner" | "owner-driver";
    requested: FleetCategory[];
  };
}
export function includesCategory(
  categories: readonly FleetCategory[],
  filter: FleetCategoryFilter,
) {
  return filter === "all" || categories.includes(filter);
}

export function seedFleet(
  workspaceId: FleetWorkspaceId,
  capabilities: readonly FleetCategory[],
): FleetOperationsState {
  const dhaka = workspaceId === "dhaka";
  const prefix = dhaka ? "DHK-" : "GZP-";
  const id = (suffix: string) => prefix + suffix;
  const categories = capabilities.filter((c) =>
    sampleCompanies[workspaceId].categories.includes(c),
  );
  const allowed = (list: FleetCategory[]) =>
    list.filter((c) => categories.includes(c));
  const time = (clock: string) => sampleDay + "T" + clock;
  const vehicles: Vehicle[] = [
    {
      id: id("V01"),
      name: "Meghna 01",
      kind: ["Passenger sedan", "যাত্রীবাহী সেডান"],
      categories: ["passenger"],
      capacity: { unit: "seats", value: 4 },
      eligible: true,
      held: false,
      rightToUse: "owned",
    },
    {
      id: id("V02"),
      name: dhaka ? "Padma 02" : "Turag 02",
      kind: ["Delivery van", "ডেলিভারি ভ্যান"],
      categories: ["delivery"],
      capacity: { unit: "kg", value: 750 },
      eligible: true,
      held: false,
      rightToUse: "leased",
    },
    {
      id: id("V03"),
      name: dhaka ? "Jamuna 03" : "Balu 03",
      kind: ["Box truck", "বক্স ট্রাক"],
      categories: allowed(["cargo", "moving"]),
      capacity: { unit: "kg", value: 3000 },
      eligible: true,
      held: false,
      rightToUse: "owned",
    },
    {
      id: id("V04"),
      name: dhaka ? "Dholai 04" : "Chilai 04",
      kind: ["Light pickup", "হালকা পিকআপ"],
      categories: allowed(["delivery", "cargo"]),
      capacity: { unit: "kg", value: 1200 },
      eligible: true,
      held: false,
      rightToUse: "owned",
    },
    {
      id: id("V05"),
      name: dhaka ? "Buriganga 05" : "Shitalakshya 05",
      kind: ["Box truck", "বক্স ট্রাক"],
      categories: ["cargo"],
      capacity: { unit: "kg", value: 2000 },
      eligible: true,
      held: true,
      rightToUse: "leased",
    },
  ];
  const drivers: Driver[] = [
    {
      id: id("D01"),
      name: "Tania Rahman",
      role: "driver",
      categories: ["passenger"],
      consented: true,
      eligible: true,
      vehicleIds: [id("V01")],
    },
    {
      id: id("D02"),
      name: dhaka ? "Shahidul Islam" : "Farid Ahmed",
      role: "driver",
      categories: ["delivery"],
      consented: true,
      eligible: true,
      vehicleIds: [id("V02"), id("V04")],
    },
    {
      id: id("D03"),
      name: dhaka ? "Mahmud Hasan" : "Rumi Akter",
      role: "driver",
      categories: allowed(["cargo", "moving"]),
      consented: true,
      eligible: true,
      vehicleIds: [id("V03"), id("V04"), id("V05")],
    },
    {
      id: id("D04"),
      name: dhaka ? "Nadia Sultana" : "Sumon Ali",
      role: "driver",
      categories: allowed(["cargo", "delivery"]),
      consented: false,
      eligible: false,
      vehicleIds: [],
    },
    {
      id: id("C01"),
      name: dhaka ? "Asif Hossain" : "Azim Khan",
      role: "crew",
      categories: allowed(["cargo", "moving"]),
      consented: true,
      eligible: true,
      vehicleIds: [],
    },
  ];
  const bookings: Booking[] = [
    {
      id: id("B01"),
      requiredCapacity: { unit: "seats", value: 2 },
      title: "Morning passenger pickup",
      titleBn: "সকালের যাত্রী পিকআপ",
      category: "passenger",
      from: "Dhanmondi",
      to: "Gulshan",
      start: time("10:00"),
      end: time("11:00"),
      phase: "accepted",
      crewIds: [],
      equipmentIds: [],
      brief: [
        "Scheduled ride · 2 passenger seats requested",
        "নির্ধারিত রাইড · যাত্রীর জন্য ২টি আসন",
      ],
      milestone: ["Pickup pending", "পিকআপ অপেক্ষমাণ"],
    },
    {
      id: id("B02"),
      requiredCapacity: { unit: "kg", value: 65 },
      title: "Branch parcel delivery",
      titleBn: "শাখা থেকে পার্সেল ডেলিভারি",
      category: "delivery",
      from: dhaka ? "Tejgaon branch" : "Tongi branch",
      to: dhaka ? "Mohakhali" : "Cherag Ali",
      start: time("08:30"),
      end: time("10:15"),
      phase: "in_service",
      reviews: [{ action: "delivery_pickup", reference: id("BR-816") }],
      crewIds: [],
      equipmentIds: [],
      assignment: {
        vehicleId: id("V02"),
        driverId: id("D02"),
        crewIds: [],
        equipmentIds: [],
      },
      brief: [
        "Origin branch released 6 packed parcels · fleet fulfillment",
        "উৎস শাখা ৬টি প্যাক করা পার্সেল ছাড় করেছে · ফ্লিট ডেলিভারি",
      ],
      milestone: [
        "Collected at branch · recipient proof pending",
        "শাখা থেকে সংগ্রহ করা হয়েছে · প্রাপকের প্রমাণ অপেক্ষমাণ",
      ],
    },
    {
      id: id("B03"),
      requiredCapacity: { unit: "kg", value: 900 },
      title: "Workshop freight collection",
      titleBn: "ওয়ার্কশপের মালামাল সংগ্রহ",
      category: "cargo",
      from: dhaka ? "Tejgaon" : "Kaliakair",
      to: dhaka ? "Gabtoli" : "Tongi",
      start: time("11:00"),
      end: time("13:00"),
      phase: "accepted",
      declared: { cartonsOrCrates: 8 },
      crewIds: [id("C01")],
      equipmentIds: [id("E01")],
      brief: [
        "Declared manifest · 8 crates, 900 kg · pickup count and condition pending",
        "ঘোষিত তালিকা · ৮টি ক্রেট, ৯০০ কেজি · পিকআপে পরিমাণ ও অবস্থা যাচাই বাকি",
      ],
      milestone: [
        "Quote version 2 confirmed · loading pending",
        "দরপত্রের দ্বিতীয় সংস্করণ নিশ্চিত · লোডিং অপেক্ষমাণ",
      ],
    },
    {
      id: id("B04"),
      requiredCapacity: { unit: "kg", value: 1500 },
      title: "Apartment moving project",
      titleBn: "বাসা বদল প্রকল্প",
      category: "moving",
      from: "Lalmatia",
      to: "Mohammadpur",
      start: time("11:30"),
      end: time("14:00"),
      phase: "accepted",
      declared: { cartonsOrCrates: 12, cabinets: 2 },
      crewIds: [id("C01")],
      equipmentIds: [id("E01")],
      brief: [
        "Survey recorded · 12 cartons and 2 cabinets · packing precedes loading",
        "জরিপ সম্পন্ন · ১২টি কার্টন ও ২টি আলমারি · প্যাকিংয়ের পরে লোডিং",
      ],
      milestone: [
        "Scope version 1 · revised work needs approval",
        "কাজের প্রথম সংস্করণ · পরিবর্তিত কাজের জন্য অনুমোদন প্রয়োজন",
      ],
    },
    {
      id: id("B05"),
      requiredCapacity: { unit: "kg", value: 40 },
      title: "Branch pickup offer",
      titleBn: "শাখা পিকআপের প্রস্তাব",
      category: "delivery",
      from: dhaka ? "Mirpur branch" : "Board Bazar branch",
      to: dhaka ? "Agargaon" : "Gazipur Chowrasta",
      start: time("09:30"),
      end: time("10:30"),
      phase: "offered",
      crewIds: [],
      equipmentIds: [],
      brief: [
        "Origin branch is preparing parcels · no product cash collection",
        "উৎস শাখায় পার্সেল প্রস্তুত হচ্ছে · পণ্যের নগদ মূল্য সংগ্রহ নেই",
      ],
      milestone: [
        "Awaiting branch readiness and offer acceptance",
        "শাখার প্রস্তুতি ও প্রস্তাব গ্রহণের অপেক্ষায়",
      ],
    },
    {
      id: id("B06"),
      requiredCapacity: { unit: "seats", value: 3 },
      title: "Passenger station transfer",
      titleBn: "যাত্রীর স্টেশন ট্রান্সফার",
      category: "passenger",
      from: "Kamalapur",
      to: "Paltan",
      start: time("08:45"),
      end: time("09:45"),
      phase: "in_service",
      reviews: [{ action: "ride_pickup", reference: id("PU-205") }],
      assignment: {
        vehicleId: id("V01"),
        driverId: id("D01"),
        crewIds: [],
        equipmentIds: [],
      },
      crewIds: [],
      equipmentIds: [],
      brief: [
        "Scheduled ride · passenger pickup recorded",
        "নির্ধারিত রাইড · যাত্রী পিকআপ নথিভুক্ত",
      ],
      milestone: ["Drop-off pending", "যাত্রী নামানো বাকি"],
    },
  ];
  const visibleJobs = bookings.filter((b) => categories.includes(b.category));
  const observations: Observation[] = [
    {
      bookingId: id("B02"),
      place: dhaka ? "Tejgaon Industrial Area" : "Tongi Station Road",
      at: time("09:12"),
      status: "observed",
      x: 63,
      y: 44,
      accuracyM: 22,
    },
    {
      bookingId: id("B06"),
      place: "Kamalapur station",
      at: time("08:52"),
      status: "stale",
      x: 31,
      y: 67,
      accuracyM: 38,
    },
  ];
  return {
    workspaceId,
    categories,
    vehicles: vehicles.filter((v) =>
      v.categories.some((c) => categories.includes(c)),
    ),
    drivers: drivers.filter((d) =>
      d.categories.some((c) => categories.includes(c)),
    ),
    bookings: visibleJobs,
    observations: observations.filter((o) =>
      visibleJobs.some((b) => b.id === o.bookingId),
    ),
    maintenance: categories.includes("cargo")
      ? [
          {
            id: id("M01"),
            resourceId: id("V05"),
            start: time("08:00"),
            end: time("12:00"),
            note: dhaka ? "Brake inspection" : "Steering inspection",
            noteBn: dhaka ? "ব্রেক পরীক্ষা" : "স্টিয়ারিং পরীক্ষা",
          },
        ]
      : [],
    unavailability: categories.includes("delivery")
      ? [
          {
            id: id("W01"),
            resourceId: id("D02"),
            start: time("12:00"),
            end: time("13:00"),
            note: "Break",
            noteBn: "বিরতি",
          },
        ]
      : [],
    shifts: drivers
      .filter(
        (d) => d.consented && d.categories.some((c) => categories.includes(c)),
      )
      .map((d) => ({
        id: d.id + "-SHIFT",
        resourceId: d.id,
        start: time("08:00"),
        end: time("15:00"),
        note: "Day shift",
        noteBn: "দিনের শিফট",
        consentedCategories: d.categories,
      })),
    equipment: allowed(["cargo", "moving"]).length
      ? [
          {
            id: id("E01"),
            name: ["Loading trolley", "লোডিং ট্রলি"],
            categories: allowed(["cargo", "moving"]),
            window: { start: time("08:00"), end: time("16:00") },
          },
        ]
      : [],
    application: { model: "company", requested: [...categories] },
  };
}

export function overlaps(a: TimeWindow, b: TimeWindow) {
  return a.start < b.end && b.start < a.end;
}
function validTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(value + ":00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value
  );
}
export function reservedResources(b: Booking) {
  return b.assignment
    ? [
        b.assignment.vehicleId,
        b.assignment.driverId,
        ...b.assignment.crewIds,
        ...b.assignment.equipmentIds,
      ]
    : [];
}
export const issueMessages = {
  capacity: [
    "The recorded seats or payload cannot cover this booking.",
    "নথিভুক্ত আসন বা ধারণক্ষমতা এই বুকিংয়ের জন্য যথেষ্ট নয়।",
  ],
  shift: [
    "A required worker has no consented availability covering this category and full service window.",
    "প্রয়োজনীয় কোনো কর্মীর এই বিভাগে পুরো সময়ের জন্য সম্মত প্রাপ্যতা নেই।",
  ],
  equipment: [
    "A required equipment item is unavailable for this category or service window.",
    "প্রয়োজনীয় কোনো সরঞ্জাম এই বিভাগে বা সেবার পুরো সময়ে পাওয়া যাবে না।",
  ],
  review: [
    "This step needs a current assignment and the preceding evidence review.",
    "এই ধাপে বর্তমান বরাদ্দ ও আগের প্রমাণ পর্যালোচনা প্রয়োজন।",
  ],
  evidence: [
    "Provide a sample evidence reference, confirm review and check the recorded counts.",
    "নমুনা প্রমাণের সূত্র দিন, পর্যালোচনা নিশ্চিত করুন এবং নথিভুক্ত সংখ্যা যাচাই করুন।",
  ],
  scope: [
    "This record is outside the current preview workspace.",
    "এই রেকর্ড বর্তমান প্রিভিউ ওয়ার্কস্পেসের বাইরে।",
  ],
  delegation: [
    "This sample role can plan dispatch only.",
    "এই নমুনা ভূমিকা শুধু ডিসপ্যাচের পরিকল্পনা করতে পারে।",
  ],
  phase: [
    "Only an accepted, unassigned booking can be planned.",
    "শুধু গৃহীত, বরাদ্দবিহীন বুকিং পরিকল্পনা করা যাবে।",
  ],
  pair: [
    "Select an eligible driver and vehicle with a verified working relationship for this category.",
    "এই বিভাগের জন্য অনুমোদিত ও পরস্পর সম্পর্কিত ড্রাইভার এবং গাড়ি বাছুন।",
  ],
  crew: [
    "A required crew member is unavailable or has not consented.",
    "প্রয়োজনীয় কর্মী উপলব্ধ নেই অথবা সম্মতি দেননি।",
  ],
  hold: [
    "The vehicle has a safety hold pending qualified assessment.",
    "যোগ্য মূল্যায়ন পর্যন্ত গাড়িটি নিরাপত্তাজনিত বিধিনিষেধে আছে।",
  ],
  conflict: [
    "A required resource is reserved or unavailable during this window.",
    "এই সময়ে প্রয়োজনীয় কোনো রিসোর্স বরাদ্দকৃত বা অনুপলব্ধ।",
  ],
  window: [
    "Choose a valid start and later end in the workspace timezone.",
    "ওয়ার্কস্পেসের সময় অনুযায়ী শুরুর ও তার পরের শেষ সময় বাছুন।",
  ],
  fields: [
    "Complete the required fields and choose an available category.",
    "প্রয়োজনীয় ঘরগুলো পূরণ করুন এবং উপলভ্য বিভাগ বাছুন।",
  ],
} as const;
export type FleetIssue = keyof typeof issueMessages;
export function inventoryReconciled(job: Booking, review: BookingReview) {
  return (
    !!job.declared &&
    review.condition === "clear" &&
    job.declared.cartonsOrCrates === review.cartonsOrCrates &&
    job.declared.cabinets === review.cabinets
  );
}
export function availableBookingActions(job: Booking): BookingAction[] {
  if (job.phase === "offered" || job.phase === "handover_review") return [];
  const reviews = job.reviews ?? [];
  if (!job.assignment)
    return job.category === "moving" ? ["moving_change"] : [];
  switch (job.category) {
    case "passenger":
      return reviews.some((r) => r.action === "ride_pickup")
        ? ["ride_handoff"]
        : ["ride_pickup"];
    case "delivery":
      return reviews.some((r) => r.action === "delivery_pickup")
        ? ["delivery_receipt", "delivery_return"]
        : ["delivery_pickup"];
    case "cargo": {
      const manifest = reviews
        .filter((r) => r.action === "cargo_manifest")
        .at(-1);
      return manifest && inventoryReconciled(job, manifest)
        ? ["cargo_handover"]
        : ["cargo_manifest"];
    }
    case "moving": {
      const inventory = reviews
        .filter((r) => r.action === "moving_inventory")
        .at(-1);
      return [
        inventory && inventoryReconciled(job, inventory)
          ? "moving_handover"
          : "moving_inventory",
        "moving_change",
      ];
    }
  }
}
function applyBookingReview(
  state: FleetOperationsState,
  change: Extract<FleetChange, { type: "review" }>,
): ChangeResult {
  const job = state.bookings.find((b) => b.id === change.bookingId);
  if (!job) return { issue: "scope" };
  if (
    (job.reviews?.length ?? 0) !== change.expectedReviews ||
    !availableBookingActions(job).includes(change.entry.action)
  )
    return { issue: "review" };
  const review = { ...change.entry, reference: change.entry.reference.trim() };
  if (
    !change.reviewed ||
    review.reference.length < 3 ||
    review.reference.length > 160
  )
    return { issue: "evidence" };
  const inventory =
    review.action === "cargo_manifest" || review.action === "moving_inventory";
  if (inventory) {
    const counts =
      review.action === "moving_inventory"
        ? [review.cartonsOrCrates, review.cabinets]
        : [review.cartonsOrCrates];
    if (
      counts.some(
        (count) =>
          count === undefined || !Number.isSafeInteger(count) || count < 0,
      ) ||
      (review.condition !== "clear" && review.condition !== "exception")
    )
      return { issue: "evidence" };
  }
  const reviews = [...(job.reviews ?? []), review];
  const handover = [
    "ride_handoff",
    "delivery_receipt",
    "delivery_return",
    "cargo_handover",
    "moving_handover",
  ].includes(review.action);
  const draftOrDiscrepancy =
    review.action === "moving_change" ||
    (inventory && !inventoryReconciled(job, review));
  const phase = draftOrDiscrepancy
    ? job.phase
    : handover
      ? "handover_review"
      : "in_service";
  let milestone: TextPair;
  if (review.action === "moving_change") milestone = job.milestone;
  else if (inventory)
    milestone = inventoryReconciled(job, review)
      ? [
          "Count and condition reconciled · handover pending",
          "পরিমাণ ও অবস্থা মেলানো হয়েছে · হস্তান্তর অপেক্ষমাণ",
        ]
      : [
          "Discrepancy recorded · recheck required",
          "অমিল নথিভুক্ত · আবার যাচাই প্রয়োজন",
        ];
  else if (review.action === "delivery_return")
    milestone = [
      "Branch return reviewed · closure pending",
      "শাখায় ফেরত পর্যালোচিত · চূড়ান্ত নিষ্পত্তি বাকি",
    ];
  else if (handover)
    milestone = [
      "Handover reviewed · closure pending",
      "হস্তান্তর পর্যালোচিত · চূড়ান্ত নিষ্পত্তি বাকি",
    ];
  else
    milestone = [
      "Pickup reviewed · handover pending",
      "পিকআপ পর্যালোচিত · হস্তান্তর বাকি",
    ];
  return {
    state: {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === job.id ? { ...job, reviews, phase, milestone } : b,
      ),
    },
  };
}
function hasConflict(
  state: FleetOperationsState,
  resourceIds: string[],
  window: TimeWindow,
) {
  return (
    state.bookings.some(
      (b) =>
        overlaps(window, b) &&
        reservedResources(b).some((r) => resourceIds.includes(r)),
    ) ||
    [...state.maintenance, ...state.unavailability].some(
      (w) => overlaps(window, w) && resourceIds.includes(w.resourceId),
    )
  );
}
export function assignmentIssue(
  state: FleetOperationsState,
  bookingId: string,
  vehicleId: string,
  driverId: string,
): FleetIssue | null {
  const job = state.bookings.find((b) => b.id === bookingId);
  if (!job || !state.categories.includes(job.category)) return "scope";
  if (job.phase !== "accepted" || job.assignment) return "phase";
  const vehicle = state.vehicles.find((v) => v.id === vehicleId);
  const driver = state.drivers.find((d) => d.id === driverId);
  if (vehicle?.held) return "hold";
  if (
    !vehicle?.eligible ||
    !driver?.eligible ||
    !driver.consented ||
    driver.role !== "driver" ||
    !vehicle.categories.includes(job.category) ||
    !driver.categories.includes(job.category) ||
    !driver.vehicleIds.includes(vehicleId)
  )
    return "pair";
  if (
    job.crewIds.some(
      (id) =>
        !state.drivers.some(
          (d) =>
            d.id === id &&
            d.role === "crew" &&
            d.consented &&
            d.eligible &&
            d.categories.includes(job.category),
        ),
    )
  )
    return "crew";
  const capacity = vehicle.capacity;
  if (
    !capacity ||
    capacity.unit !== job.requiredCapacity.unit ||
    capacity.value < job.requiredCapacity.value
  )
    return "capacity";
  const covers = (w: TimeWindow) => w.start <= job.start && job.end <= w.end;
  if (
    [driverId, ...job.crewIds].some(
      (id) =>
        !state.shifts.some(
          (w) =>
            w.resourceId === id &&
            w.consentedCategories?.includes(job.category) &&
            covers(w),
        ),
    )
  )
    return "shift";
  if (
    job.equipmentIds.some(
      (id) =>
        !state.equipment.some(
          (item) =>
            item.id === id &&
            item.categories.includes(job.category) &&
            covers(item.window),
        ),
    )
  )
    return "equipment";
  return hasConflict(
    state,
    [vehicleId, driverId, ...job.crewIds, ...job.equipmentIds],
    job,
  )
    ? "conflict"
    : null;
}
export type FleetChange =
  | {
      type: "review";
      bookingId: string;
      entry: BookingReview;
      reviewed: boolean;
      expectedReviews: number;
    }
  | { type: "assign"; bookingId: string; vehicleId: string; driverId: string }
  | { type: "maintenance" | "unavailability" | "shifts"; entry: PlannedWindow }
  | { type: "register"; id: string; name: string; category: FleetCategory }
  | { type: "invite"; id: string; name: string; category: FleetCategory }
  | { type: "application"; draft: FleetOperationsState["application"] };
type ChangeResult =
  | { state: FleetOperationsState; issue?: undefined }
  | { state?: undefined; issue: FleetIssue };
export function applyFleetChange(
  state: FleetOperationsState,
  change: FleetChange,
): ChangeResult {
  if (change.type === "assign") {
    const issue = assignmentIssue(
      state,
      change.bookingId,
      change.vehicleId,
      change.driverId,
    );
    if (issue) return { issue };
    return {
      state: {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === change.bookingId
            ? {
                ...b,
                assignment: {
                  vehicleId: change.vehicleId,
                  driverId: change.driverId,
                  crewIds: [...b.crewIds],
                  equipmentIds: [...b.equipmentIds],
                },
              }
            : b,
        ),
      },
    };
  }
  if (state.workspaceId !== "dhaka") return { issue: "delegation" };
  if (change.type === "review") return applyBookingReview(state, change);
  if (change.type === "application") {
    if (
      !change.draft.requested.length ||
      change.draft.requested.some((c) => !state.categories.includes(c))
    )
      return { issue: "fields" };
    return { state: { ...state, application: change.draft } };
  }
  if (change.type === "register" || change.type === "invite") {
    const name = change.name.trim();
    if (
      !name ||
      name.length > 80 ||
      !state.categories.includes(change.category)
    )
      return { issue: "fields" };
    if (change.type === "register") {
      const vehicle: Vehicle = {
        id: change.id,
        name,
        kind: ["Vehicle draft", "গাড়ির খসড়া"],
        categories: [change.category],
        capacity: null,
        eligible: false,
        held: false,
        rightToUse: "review",
      };
      return { state: { ...state, vehicles: [...state.vehicles, vehicle] } };
    }
    const driver: Driver = {
      id: change.id,
      name,
      role: "driver",
      categories: [change.category],
      eligible: false,
      consented: false,
      vehicleIds: [],
    };
    return { state: { ...state, drivers: [...state.drivers, driver] } };
  }
  const { entry } = change;
  const resources =
    change.type === "maintenance" ? state.vehicles : state.drivers;
  if (!resources.some((r) => r.id === entry.resourceId))
    return { issue: "scope" };
  if (
    !validTime(entry.start) ||
    !validTime(entry.end) ||
    entry.start >= entry.end
  )
    return { issue: "window" };
  if (!entry.note.trim() || entry.note.trim().length > 160)
    return { issue: "fields" };
  // A proposed shift is a staffing draft, not a reservation of the worker.
  const occupied =
    change.type === "shifts"
      ? state.shifts.some(
          (w) => w.resourceId === entry.resourceId && overlaps(entry, w),
        )
      : hasConflict(state, [entry.resourceId], entry);
  if (occupied) return { issue: "conflict" };
  return {
    state: {
      ...state,
      [change.type]: [
        ...state[change.type],
        {
          id: entry.id,
          resourceId: entry.resourceId,
          start: entry.start,
          end: entry.end,
          note: entry.note.trim(),
        },
      ],
    },
  };
}
export function fleetMetrics(
  state: FleetOperationsState,
  category: FleetCategoryFilter = "all",
) {
  const vehicles = state.vehicles.filter((v) =>
    includesCategory(v.categories, category),
  );
  const drivers = state.drivers.filter((d) =>
    includesCategory(d.categories, category),
  );
  const jobs = state.bookings.filter((b) =>
    includesCategory([b.category], category),
  );
  const active = (window: TimeWindow) =>
    window.start <= snapshotTime && snapshotTime < window.end;
  return {
    vehicles: vehicles.length,
    drivers: drivers.filter((d) => d.role === "driver").length,
    awaitingAssignment: jobs.filter(
      (b) => b.phase === "accepted" && !b.assignment,
    ).length,
    assigned: jobs.filter((b) => b.assignment).length,
    maintenance: state.maintenance.filter((w) =>
      vehicles.some((v) => v.id === w.resourceId),
    ).length,
    availableVehicles: vehicles.filter(
      (v) =>
        v.eligible &&
        !v.held &&
        !state.maintenance.some((w) => w.resourceId === v.id && active(w)) &&
        !state.bookings.some(
          (b) => b.assignment?.vehicleId === v.id && active(b),
        ),
    ).length,
  };
}
