import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import {
  alertPath,
  initialCases,
  visibleFleetAlerts,
  workspaceAlerts,
  inboxAlerts,
} from "../app/fleet/assistance-data";
import { pageLoader, workspaceLoader } from "../app/lib/loaders.server";
import { sessionStorage } from "../app/lib/session.server";
import { action as proxyWrite } from "../app/routes/backend";

test("notification destinations respect scope, expiry and the case's workspace", () => {
  for (const workspace of ["dhaka", "gazipur"] as const) {
    const all = workspaceAlerts(workspace);
    const visible = visibleFleetAlerts(all, ["support"]);
    const urgent = all.find((alert) => alert.priority === "urgent")!;
    const read = new Set<string>();
    assert.deepEqual(inboxAlerts(all, read, false, true), [urgent]);
    assert.equal(inboxAlerts(all, read, true, true).length, 2);
    read.add(urgent.id);
    assert.equal(inboxAlerts(all, read, false, true).length, 0);
    assert.equal(inboxAlerts(all, read, true, true).length, 1);
    assert.equal(inboxAlerts(all, read, true, false).length, all.length);
    assert.equal(
      visible.some((alert) => alert.priority === "urgent"),
      true,
    );
    assert.ok(visible.every((alert) => alert.destination === "support"));
    for (const alert of all) {
      assert.equal(alertPath(alert, []), null);
      if (alert.expired)
        assert.equal(alertPath(alert, ["dispatch", "support"]), null);
      if (alert.caseId) {
        assert.ok(
          initialCases(workspace).some((item) => item.id === alert.caseId),
        );
        assert.equal(
          alertPath(alert, ["support"]),
          "/workspace/support?case=" + alert.caseId,
        );
      }
    }
  }
  const otherIds = new Set(initialCases("gazipur").map((item) => item.id));
  assert.ok(initialCases("dhaka").every((item) => !otherIds.has(item.id)));
});

test("Fleet personal loaders use only the authenticated account's ticket list and profile", async () => {
  const oldBase = process.env.API_BASE_URL;
  const oldSecret = process.env.SESSION_SECRET;
  const oldPreview = process.env.PORTAL_ENABLE_PREVIEW;
  const hits: string[] = [];
  const ticket = {
    category: "general",
    subject: "Sample ticket",
    body: "Request for review.",
    ai_consent: false,
  };
  const ticketId = "00000000-0000-4000-8000-000000000001";
  const server = createServer(async (request, response) => {
    hits.push(request.url ?? "");
    assert.equal(request.headers.authorization, "Bearer account-token");
    if (request.method === "POST") {
      assert.equal(request.url, "/api/v1/support/tickets");
      let raw = "";
      for await (const chunk of request) raw += chunk;
      assert.deepEqual(JSON.parse(raw), ticket);
      response.writeHead(201, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ id: ticketId, status: "open" }));
      return;
    }
    const data = request.url?.endsWith("/support/tickets")
      ? {
          tickets: [
            {
              id: "case-1",
              subject: "My ticket",
              internal_notes: ["unrelated-field"],
            },
          ],
        }
      : { name: "My profile", country_code: "BD", unrelated_field: "private" };
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ success: true, data }));
  });
  try {
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const address = server.address();
    assert.ok(address && typeof address === "object");
    process.env.API_BASE_URL = `http://127.0.0.1:${address.port}/api/v1`;
    process.env.SESSION_SECRET =
      "sample-only-secret-for-fleet-loader-verification";
    process.env.PORTAL_ENABLE_PREVIEW = "true";
    const storage = sessionStorage()!;
    const session = await storage.getSession();
    session.set("user", {
      id: "fake-account",
      name: "Sample user",
      role: "fleet_owner",
      country_code: "BD",
    });
    session.set("accessToken", "account-token");
    const cookie = await storage.commitSession(session);
    const request = (path: string) =>
      new Request("https://fleet.example.invalid" + path, {
        headers: { Cookie: cookie },
      });
    const preview = await workspaceLoader(request("/?preview=1"));
    assert.equal(preview.data.user, null);
    assert.equal(
      (await pageLoader(request("/workspace/support?preview=1"), "support"))
        .data.connected,
      false,
    );
    const restrictedPage = (path: string, section: string) =>
      assert.rejects(
        () => pageLoader(request(path), section),
        (error: unknown) => error instanceof Response && error.status === 404,
      );
    await restrictedPage(
      "/workspace/payroll?preview=1&company=gazipur",
      "payroll",
    );
    await restrictedPage("/?preview=1&company=gazipur&category=moving", "home");
    await restrictedPage("/?preview=1&company=missing", "home");
    assert.equal(
      (await pageLoader(request("/workspace/dispatch"), "dispatch")).data
        .pending,
      true,
    );
    assert.deepEqual(hits, []);
    const support = await pageLoader(request("/workspace/support"), "support");
    assert.equal(support.data.pending, false);
    assert.equal(support.data.entries[0].subject, "My ticket");
    assert.equal(
      JSON.stringify(support.data).includes("unrelated-field"),
      false,
    );
    const settings = await pageLoader(
      request("/workspace/settings"),
      "settings",
    );
    assert.equal(settings.data.pending, false);
    assert.deepEqual(settings.data.detail, {
      name: "My profile",
      country_code: "BD",
    });
    assert.deepEqual(hits, ["/api/v1/support/tickets", "/api/v1/users/me"]);
    const created = await proxyWrite({
      params: { "*": "support/tickets" },
      request: new Request(
        "https://fleet.example.invalid/api/backend/support/tickets",
        {
          method: "POST",
          headers: {
            Cookie: cookie,
            Origin: "https://fleet.example.invalid",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(ticket),
        },
      ),
    } as never);
    assert.ok("success" in created.data && created.data.data.id === ticketId);
    process.env.PORTAL_ENABLE_PREVIEW = "false";
    const before = hits.length;
    await restrictedPage("/workspace/support?preview=1", "support");
    await assert.rejects(
      () => workspaceLoader(request("/?preview=1")),
      (error: unknown) => error instanceof Response && error.status === 404,
    );
    assert.equal(hits.length, before);
    const live = await workspaceLoader(request("/"));
    assert.equal(live.data.previewAvailable, false);
    assert.equal(live.data.preview, false);
    assert.equal(live.data.user?.id, "fake-account");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    for (const [key, value] of Object.entries({
      API_BASE_URL: oldBase,
      SESSION_SECRET: oldSecret,
      PORTAL_ENABLE_PREVIEW: oldPreview,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
