import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import type { ProcessFramework } from "../../src/lib/qa-process";

const api = "http://127.0.0.1:55439/api";
const ingest = "/api/ontik/ingest";
const state = "/api/ontik/state";
const flow = "/ontik/qa-process-flow";
const email = "qa-flow-owner@example.test";
const password = process.env.QA_FLOW_BROWSER_PASSWORD!;
const automation = { Authorization: `Bearer ${process.env.QA_FLOW_INGEST_TOKEN}` };
const source = JSON.parse(readFileSync(resolve("../backend/data/qa-process-flow.json"), "utf8").replace(/^\uFEFF/, ""));
const smokeFile = source.steps.find(({ id }: { id: string }) => id === "QA-14").docs[0];
const smokePath = source.documents.find(({ file }: { file: string }) => file === smokeFile).folder_path;
const loadReport = "Load Test Report.xlsx";

test("owner can follow the process, find templates, track XYPO and save framework edits", async ({ page, request }) => {
  const runAt = new Date().toISOString();
  const reset = await request.post(ingest, {
    headers: automation, data: { kind: "morning", run_at: runAt, process_progress: [
      { project: "XYPO", step_id: "QA-14", status: "not_started", owner_person: null, note: null, delivery_link: null },
      { project: "XYPO", step_id: "QA-22", status: "not_started", note: null },
    ] },
  });
  expect(reset.status()).toBe(200);
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL("**/dashboard");
  await page.goto(flow);

  await test.step("Journey lists every milestone and expands exact template details", async () => {
    await expect(page.getByRole("tab", { name: "Journey" })).toHaveAttribute("aria-selected", "true");
    const names = page.getByRole("heading", { level: 3 });
    await expect(names).toHaveText(source.milestones.map(({ name }: { name: string }) => name));
    await expect(page.locator('button[id^="qa-step-"]')).toHaveCount(36);
    const smoke = page.getByRole("button", { name: /QA-14 Build Smoke/ });
    await smoke.click();
    const details = page.locator("#qa-detail-QA-14");
    await expect(details.getByText("Deliverable", { exact: true })).toBeVisible();
    await expect(details.getByRole("button", { name: smokeFile, exact: true })).toBeVisible();
    await expect(details.getByText(smokePath, { exact: true }).first()).toBeVisible();
    await details.getByRole("button", { name: smokeFile, exact: true }).click();
    const drawer = page.getByRole("dialog", { name: smokeFile, exact: true });
    await expect(drawer.getByText(smokePath, { exact: true })).toBeVisible();
    await drawer.getByRole("button", { name: "Close" }).click();
    await expect(details.getByRole("button", { name: smokeFile, exact: true })).toBeFocused();
  });

  await test.step("template search and QA reference jump to the right expanded step", async () => {
    await page.getByRole("tab", { name: "Documents" }).click();
    await page.getByLabel("Search templates").fill("load");
    const results = page.getByRole("list", { name: "Templates" });
    for (const file of ["Performance Scenarios and Targets.xlsx", loadReport]) {
      const card = results.getByRole("listitem").filter({ has: page.getByRole("button", { name: file, exact: true }) });
      await expect(card.getByRole("button", { name: "QA-22" })).toBeVisible();
    }
    await results.getByRole("button", { name: loadReport, exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "QA-22", exact: true }).click();
    const performance = page.getByRole("button", { name: /QA-22 Performance and Load Test/ });
    await expect(performance).toBeFocused();
    await expect(performance).toHaveAttribute("aria-expanded", "true");
  });

  await test.step("project progress displays done, blocked and not started separately", async () => {
    await page.getByLabel("Project", { exact: true }).selectOption({ label: "XYPO" });
    const smoke = page.locator("#qa-step-QA-14");
    if (await smoke.getAttribute("aria-expanded") === "false") await smoke.click();
    await page.locator("#qa-detail-QA-14").getByRole("button", { name: "Update progress" }).click();
    const drawer = page.getByRole("dialog", { name: "Update QA-14 progress" });
    await drawer.getByLabel("Status").selectOption("done");
    await drawer.getByLabel("Assigned owner").selectOption("Nourin");
    await drawer.getByLabel("Delivery link").fill("https://example.com/qa/smoke-run");
    await drawer.getByLabel("Progress note").fill("Build smoke passed.");
    await drawer.getByRole("button", { name: "Save progress" }).click();
    await expect(drawer).toBeHidden();
    await expect(page.locator("#qa-detail-QA-14").getByRole("link", { name: "Open delivery evidence" }))
      .toHaveAttribute("href", "https://example.com/qa/smoke-run");

    await page.locator("#qa-detail-QA-22").getByRole("button", { name: "Update progress" }).click();
    const blocked = page.getByRole("dialog", { name: "Update QA-22 progress" });
    await blocked.getByLabel("Status").selectOption("blocked");
    await blocked.getByRole("button", { name: "Save progress" }).click();
    await expect(blocked).toBeHidden();
    await expect(page.getByRole("progressbar", { name: "Overall project progress" })).toHaveAttribute("aria-valuenow", "3");
    await expect(page.getByText("1 blocked", { exact: true })).toBeVisible();
    await expect(page.getByText("34 not started", { exact: true })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Code freeze, test and sprint review progress" }))
      .toHaveAttribute("aria-valuetext", "1 of 22 applicable steps done");
    await page.getByLabel("Project", { exact: true }).selectOption({ label: "Key Chat" });
    await expect(page.getByRole("progressbar", { name: "Overall project progress" })).toHaveAttribute("aria-valuenow", "0");
    await page.getByLabel("Project", { exact: true }).selectOption({ label: "XYPO" });
  });

  await test.step("mobile Drive map shows the exact destination for the load report", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("tab", { name: "Documents" }).focus();
    await page.getByRole("tab", { name: "Documents" }).press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Drive map" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("link", { name: "Open Example Project Drive" })).toHaveAttribute("href", source.drive_example_folder);
    await page.getByText("2. QA", { exact: true }).click();
    await page.getByText("06 Performance Test Suite", { exact: true }).click();
    const performance = page.getByText("06 Performance Test Suite", { exact: true }).locator("../..");
    const performanceRuns = performance.getByText("Test Runs", { exact: true });
    await performanceRuns.click();
    await page.getByRole("button", { name: loadReport }).click();
    const drawer = page.getByRole("dialog", { name: loadReport });
    await expect(drawer.getByText("2. QA / 06 Performance Test Suite / Test Runs / [run folder]", { exact: true })).toBeVisible();
    await drawer.getByRole("button", { name: "Close" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await page.getByRole("tab", { name: "Flow", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Sprint loop" })).toBeVisible();
    await expect(page.getByText("Project sign-off and handover", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Roles" }).click();
    await expect(page.getByRole("heading", { name: "QA Lead", exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Rules" }).click();
    await expect(page.getByRole("heading", { name: "Keep credentials in the vault" })).toBeVisible();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await page.getByRole("tab", { name: "Documents" }).click();
    await page.getByLabel("Search templates").fill("Credentials Doc");
    await page.getByRole("button", { name: "Credentials Doc.docx", exact: true }).click();
    const restricted = page.getByRole("dialog", { name: "Credentials Doc.docx" });
    await expect(restricted.getByText(/Restricted document/)).toBeVisible();
    await expect(restricted.getByRole("link")).toHaveCount(0);
    await expect(restricted.getByRole("button", { name: "Edit guidance" })).toHaveCount(0);
    await restricted.getByRole("button", { name: "Close" }).click();
  });

  await test.step("framework edits survive reload and idempotent ingest", async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByRole("tab", { name: "Journey" }).click();
    await page.locator("#qa-detail-QA-14").getByRole("button", { name: "Edit step" }).click();
    const edit = page.getByRole("dialog", { name: "Edit QA-14 step" });
    await edit.getByLabel("Step note").fill("Attach the smoke run record after review.");
    await edit.getByRole("button", { name: "Save", exact: true }).click();
    await expect(edit).toBeHidden();

    await page.getByRole("tab", { name: "Documents" }).click();
    await page.getByLabel("Search templates").fill("load");
    await page.getByRole("button", { name: loadReport, exact: true }).click();
    const template = page.getByRole("dialog", { name: loadReport });
    await template.getByRole("button", { name: "Edit guidance" }).click();
    await template.getByLabel("Instruction 1", { exact: true }).fill("Record the achieved load after each approved run.");
    await template.getByLabel("Template note").fill("Use the approved project folder.");
    await template.getByRole("button", { name: "Save guidance" }).click();
    await expect(template.getByText("Use the approved project folder.", { exact: true })).toBeVisible();

    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await request.post(ingest, {
        headers: automation,
        data: { kind: "morning", run_at: runAt, process_framework: source,
          process_progress: [{ project: "XYPO", step_id: "QA-14", status: "done" }] },
      });
      expect(response.status()).toBe(200);
    }
    const result = await request.get(state, { headers: automation });
    expect(result.status()).toBe(200);
    const { process } = await result.json() as { process: ProcessFramework };
    expect(process.steps).toHaveLength(36);
    expect(process.documents).toHaveLength(33);
    expect(process.milestones).toHaveLength(8);
    expect(process.drive_tree).toHaveLength(28);
    expect(process.steps.find(({ id }) => id === "QA-14")?.note).toBe("Attach the smoke run record after review.");
    expect(process.documents.find(({ file }) => file === loadReport)?.usage[0])
      .toBe("Record the achieved load after each approved run.");
    expect(process.progress.filter((row) => row.project === "XYPO" && row.step_id === "QA-14")).toEqual([
      expect.objectContaining({ status: "done", delivery_link: "https://example.com/qa/smoke-run", owner_person: "Nourin" }),
    ]);
    await page.reload();
    await page.getByRole("tab", { name: "Documents" }).click();
    await page.getByLabel("Search templates").fill("load");
    await page.getByRole("button", { name: loadReport, exact: true }).click();
    await expect(page.getByRole("dialog").getByText("Use the approved project folder.", { exact: true })).toBeVisible();
  });
});

test("automation remains compatible and a signed-in non-owner cannot change QA data", async ({ request }) => {
  const missing = await request.get(state);
  expect(missing.status()).toBe(401);
  const wrong = await request.post(ingest, { headers: { Authorization: "Bearer wrong" }, data: {} });
  expect(wrong.status()).toBe(401);
  const previousPayload = { kind: "night", run_at: new Date().toISOString(), last_seen: { jira: "qa-flow-test" } };
  const accepted = await request.post(ingest, { headers: automation, data: previousPayload });
  expect(accepted.status()).toBe(200);
  expect((await accepted.json()).counts).toMatchObject({ people: 0, projects: 0, tasks: 0, digest: 0 });

  const stranger = await request.post(`${api}/auth/register`, {
    data: { name: "Other test user", email: `other-${randomUUID()}@example.test`, password },
  });
  expect(stranger.status()).toBe(201);
  const { accessToken } = await stranger.json();
  const headers = { Authorization: `Bearer ${accessToken}` };
  expect((await request.get(`${api}/ontik/workspace`, { headers })).status()).toBe(403);
  expect((await request.put(`${api}/ontik/workspace/process/progress`, { headers, data: {} })).status()).toBe(403);

  const invalid = await request.post(ingest, {
    headers: automation, data: { ...previousPayload, process_progress: [
      { project: "XYPO", step_id: "QA-14", status: "done", delivery_link: "https://example.com/run?access_token=demo" },
    ] },
  });
  expect(invalid.status()).toBe(400);

  const owner = await request.post(`${api}/auth/login`, { data: { email, password } });
  expect(owner.status()).toBe(200);
  const ownerHeaders = { Authorization: `Bearer ${(await owner.json()).accessToken}` };
  const legacy = await request.post(`${api}/ontik/workspace/entries/process_steps`, {
    headers: ownerHeaders, data: {
      step_no: 14, title: "Existing process notes", owner_role: "QA lead", input_docs: [],
      checklist_ids: ["QA-14"], notes: "Keep the existing record.",
    },
  });
  expect(legacy.status()).toBe(201);
  const refresh = await request.post(ingest, { headers: automation, data: { ...previousPayload, process_framework: source } });
  expect(refresh.status()).toBe(200);
  const workspace = await request.get(`${api}/ontik/workspace`, { headers: ownerHeaders });
  const { process, process_steps } = await workspace.json();
  expect(process.steps.find(({ id }: { id: string }) => id === "QA-14").phase).toBe("Build Smoke");
  expect(process_steps.find(({ step_no }: { step_no: number }) => step_no === 14).notes).toBe("Keep the existing record.");
});
