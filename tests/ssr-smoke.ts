import assert from "node:assert/strict";
import { createRequestHandler } from "react-router";
import { portal } from "../app/config";
import { sampleCompanies } from "../app/fleet/navigation";

const buildPath = new URL("../build/server/index.js", import.meta.url).href;
const handle = createRequestHandler(await import(buildPath), "production");
let checked = 0;

async function render(path: string, expectedStatus = 200) {
  const response = await handle(
    new Request("https://portal.example.invalid" + path),
  );
  assert.equal(response.status, expectedStatus, path);
  const html = await response.text();
  if (expectedStatus === 200) {
    assert.match(response.headers.get("Cache-Control") ?? "", /no-store/, path);
    assert.doesNotMatch(html, /Oops!/, path);
  }
  checked++;
  return html;
}

function main(html: string) {
  const match = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/);
  assert.ok(match, "expected a main landmark");
  return match[1];
}

const headings: Record<string, string> = {
  home: "Fleet overview",
  bookings: "Bookings",
  dispatch: "Dispatch board",
  schedule: "Resource schedule",
  tracking: "Fleet map",
  vehicles: "Vehicle inventory",
  drivers: "Drivers &amp; crew",
  maintenance: "Maintenance",
  compliance: "Safety &amp; compliance",
  onboarding: "Fleet onboarding",
  team: "Team &amp; delegated access",
  expenses: "Fuel &amp; operating expenses",
  settlements: "Revenue &amp; settlement",
  payroll: "Private payroll",
  accounting: "Accounting &amp; profitability",
  reports: "Fleet performance reports",
  intelligence: "Fleet intelligence",
  notifications: "Notification inbox",
  support: "Fleet support cases",
  settings: "Account settings",
};

const previousPreview = process.env.PORTAL_ENABLE_PREVIEW;
try {
  process.env.PORTAL_ENABLE_PREVIEW = "true";
  await render("/login");
  assert.match(main(await render("/")), /Fleet operations/);
  for (const { id } of portal.nav) {
    const path = id === "home" ? "/" : "/workspace/" + id;
    const sample = await render(path + "?preview=1");
    assert.match(sample, /Interactive preview/, path);
    assert.ok(
      main(sample).includes(">" + headings[id] + "</h"),
      path + " must render its own heading",
    );
    const live = await render(path);
    assert.doesNotMatch(
      main(live),
      /DHK-[BVDH]\d|GZP-[BVDH]\d|DHK-S104|Morning passenger pickup/,
      path,
    );
    if (!["home", "settings", "support"].includes(id))
      assert.match(main(live), /Company access required/, path);
  }
  for (const id of sampleCompanies.gazipur.sections) {
    const path = id === "home" ? "/" : "/workspace/" + id;
    const scoped = await render(
      path + "?preview=1&company=gazipur&category=cargo",
    );
    assert.ok(main(scoped).includes(">" + headings[id] + "</h"), path);
    assert.doesNotMatch(main(scoped), /DHK-[BVDH]\d|DHK-S104/, path);
  }
  const cargoBooking = main(
    await render(
      "/workspace/bookings?preview=1&category=cargo&booking=DHK-B03",
    ),
  );
  const dispatchLink = cargoBooking.match(
    /href="([^"]*\/workspace\/dispatch\?[^"]*booking=DHK-B03[^"]*)"/,
  );
  assert.ok(
    dispatchLink,
    "an accepted cargo booking must link to its dispatch planner",
  );
  const dispatchPath = dispatchLink[1].replaceAll("&amp;", "&");
  assert.match(dispatchPath, /category=cargo/);
  assert.match(main(await render(dispatchPath)), /Plan resource assignment/);
  await render("/workspace/payroll?preview=1&company=gazipur", 404);
  await render(
    "/workspace/dispatch?preview=1&company=gazipur&category=moving",
    404,
  );
  await render("/workspace/vehicles?preview=1&company=unknown", 404);
  await render("/api/backend/users/me", 401);

  process.env.PORTAL_ENABLE_PREVIEW = "false";
  assert.doesNotMatch(main(await render("/")), /preview=1/);
  await render("/workspace/support?preview=1", 404);
} finally {
  if (previousPreview === undefined) delete process.env.PORTAL_ENABLE_PREVIEW;
  else process.env.PORTAL_ENABLE_PREVIEW = previousPreview;
}
console.log(`${portal.name}: ${checked} production requests checked.`);
