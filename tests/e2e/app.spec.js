import { expect, test } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const thisFile = fileURLToPath(import.meta.url);
const thisDir = path.dirname(thisFile);
const foreflightSampleCsv = path.resolve(thisDir, "../fixtures/foreflight-sample.csv");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("empty state supports first-aircraft entry and menu open", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "No Aircraft Selected" })).toBeVisible();
  await expect(page.getByText("Please add an aircraft to get started.")).toBeVisible();
  await expect(page.locator("#add-first-aircraft-btn")).toBeVisible();
  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:/);
  await expect(page.locator("#aircraft-menu-button")).not.toContainText("None");

  await openAircraftMenu(page);
  await expect(page.locator("#aircraft-menu-items")).toContainText("New aircraft");

  await page.locator("#add-first-aircraft-btn").click();
  await expect(page.locator("#new-aircraft-panel")).toBeVisible();
});

test("create aircraft and show current selection first in menu", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });

  await addAircraft(page, {
    manufacturer: "Piper",
    model: "PA-28",
    registration: "N208CD",
  });

  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:\s*N208CD/);
  await openAircraftMenu(page);

  const menuItems = page.locator('#aircraft-menu-items button[data-action]');
  await expect(menuItems.first()).toContainText("N208CD");
  await expect(page.locator("#aircraft-menu-items button.aircraft-menu-item.active")).toContainText("N208CD");
  await expect(page.locator("#aircraft-menu-items")).toContainText("N104AB");
  await expect(page.locator("#aircraft-menu-items")).toContainText("New aircraft");
});

test("flight flow supports optional numbers, defaults, airport autocomplete, and edit", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });

  await expect(page.locator("#add-flight-panel")).toBeHidden();
  await openAddFlightPanel(page);
  await expect(page.locator("#add-flight-panel")).toBeVisible();
  await page.locator("#toggle-flight-form-btn").click();
  await expect(page.locator("#add-flight-panel")).toBeHidden();
  await openAddFlightPanel(page);
  await expect(page.locator("#add-flight-panel")).toBeVisible();

  await page.locator("#flight-date").fill("2026-03-10");
  await page.locator("#departure").fill("KSDL");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("100.0");
  await page.locator("#hobbs-end").fill("101.2");
  await page.locator("#tach-start").fill("200.0");
  await page.locator("#tach-end").fill("200.7");
  await page.locator("#notes").fill("Initial flight");
  await page.locator("#save-btn").click();

  const row = page.locator("#flight-table tr").first();
  await expect(row).toContainText("KSDL → KFFZ");
  await expect(row).toContainText("100.0 - 101.2");
  await expect(row).toContainText("200.0 - 200.7");
  await expect(row).toContainText("-");

  await expect(page.locator("#hobbs-start")).toHaveValue("101.2");
  await expect(page.locator("#tach-start")).toHaveValue("200.7");

  const airportValues = await page.locator("#airport-list option").evaluateAll((options) =>
    options.map((option) => option.value),
  );
  expect(airportValues).toContain("KSDL");
  expect(airportValues).toContain("KFFZ");

  await row.getByRole("button", { name: "Edit" }).click();
  await page.locator("#fuel-added").fill("12.5");
  await page.locator("#notes").fill("Updated note");
  await page.locator("#save-btn").click();

  await expect(page.locator("#flight-table tr").first()).toContainText("Updated note");
  await expect(page.locator("#flight-table tr").first()).toContainText("12.5 gal");
});

test("vor entry and edit updates snapshot", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });

  await page.locator("#vor-date").fill("2026-03-05");
  await page.locator("#vor-method").selectOption("VOT");
  await page.locator("#vor-reference").fill("KSDL VOT");
  await page.locator("#vor-obs").fill("180");
  await page.locator("#vor-indication").fill("182");
  await page.locator("#save-vor-btn").click();

  await expect(page.locator("#vor-table tr").first()).toContainText("2.0");
  await expect(page.locator("#snap-last-vor")).toHaveText("2026-03-05");

  await page.locator("#vor-table tr").first().getByRole("button", { name: "Edit" }).click();
  await page.locator("#vor-indication").fill("183");
  await page.locator("#vor-error").fill("");
  await page.locator("#save-vor-btn").click();

  await expect(page.locator("#vor-table tr").first()).toContainText("3.0");
});

test("records are scoped by selected aircraft", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });
  await addAircraft(page, {
    manufacturer: "Piper",
    model: "PA-28",
    registration: "N208CD",
  });

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill("2026-03-08");
  await page.locator("#departure").fill("KPHX");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("50.0");
  await page.locator("#hobbs-end").fill("51.0");
  await page.locator("#save-btn").click();

  await selectAircraft(page, "N104AB");
  await expect(page.locator("#total-flights")).toHaveText("0");
  await expect(page.locator("#flight-table tr")).toHaveCount(0);

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill("2026-03-09");
  await page.locator("#departure").fill("KSDL");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("10.0");
  await page.locator("#hobbs-end").fill("10.5");
  await page.locator("#tach-start").fill("20.0");
  await page.locator("#tach-end").fill("20.4");
  await page.locator("#save-btn").click();

  await expect(page.locator("#total-flights")).toHaveText("1");
  await expect(page.locator("#snap-current-hobbs")).toHaveText("10.5");

  await selectAircraft(page, "N208CD");
  await expect(page.locator("#total-flights")).toHaveText("1");
  await expect(page.locator("#snap-current-hobbs")).toHaveText("51.0");
});

test("delete aircraft removes all associated records", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill("2026-03-10");
  await page.locator("#departure").fill("KSDL");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("100.0");
  await page.locator("#hobbs-end").fill("101.0");
  await page.locator("#save-btn").click();

  await page.locator("#vor-date").fill("2026-03-10");
  await page.locator("#vor-method").selectOption("VOT");
  await page.locator("#vor-reference").fill("KSDL VOT");
  await page.locator("#save-vor-btn").click();

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#delete-aircraft-btn").click();

  await expect(page.getByRole("heading", { name: "No Aircraft Selected" })).toBeVisible();
  await expect(page.locator("#add-first-aircraft-btn")).toBeVisible();
  await expect(page.locator("#flight-table tr")).toHaveCount(0);
  await expect(page.locator("#vor-table tr")).toHaveCount(0);
  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:/);
});

test("state persists after page reload on same origin", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill("2026-03-07");
  await page.locator("#departure").fill("KSDL");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("20.0");
  await page.locator("#hobbs-end").fill("21.0");
  await page.locator("#save-btn").click();

  await page.locator("#vor-date").fill("2026-03-07");
  await page.locator("#vor-reference").fill("KSDL VOT");
  await page.locator("#save-vor-btn").click();

  await page.locator("#profile-last-annual").fill("2026-02-01");
  await page.locator("#profile-elt-check").fill("2026-02-15");
  await page.locator("#aircraft-profile-form button[type='submit']").click();

  await page.reload();

  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:\s*N104AB/);
  await expect(page.locator("#flight-table tr")).toHaveCount(1);
  await expect(page.locator("#vor-table tr")).toHaveCount(1);
  await expect(page.locator("#snap-last-annual")).toHaveText("2026-02-01");
  await expect(page.locator("#snap-elt-check")).toHaveText("2026-02-15");
});

test("clear data removes all stored records and resets context", async ({ page }) => {
  await page.goto("/?debug=1");

  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "172S",
    registration: "N104AB",
    fromEmptyState: true,
  });

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill("2026-03-08");
  await page.locator("#departure").fill("KSDL");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("100.0");
  await page.locator("#hobbs-end").fill("101.0");
  await page.locator("#save-btn").click();
  await expect(page.locator("#total-flights")).toHaveText("1");

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#clear-data-btn").click();

  await expect(page.getByRole("heading", { name: "No Aircraft Selected" })).toBeVisible();
  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:/);
  await expect(page.locator("#total-flights")).toHaveText("0");
  await expect(page.locator("#total-flights-all")).toHaveText("0");
  await expect(page.locator("#flight-table tr")).toHaveCount(0);
});

test("foreflight csv import review flow imports flights and respects duplicate discard policy", async ({ page }) => {
  await page.locator("#open-import-btn").click();
  await expect(page.locator("#import-modal")).toBeVisible();
  await expect(page.locator("#confirm-import-btn")).toBeDisabled();

  await page.locator("#import-file").setInputFiles(foreflightSampleCsv);
  await expect(page.locator("#import-preview-view")).toBeVisible();
  await expect(page.locator(".staged-file-name")).toContainText("foreflight-sample.csv");
  await expect(page.locator("#import-parse-summary")).toContainText("rows staged");
  await expect(page.locator("#confirm-import-btn")).toBeEnabled();
  await expect(page.locator("#import-preview-head")).toHaveText("");
  await expect(page.locator("#import-preview-body")).toContainText("ForeFlight Logbook Import");
  await expect(page.locator("#import-preview-body")).toContainText("N555ZZ");
  await page.locator("button[data-aircraft-policy='add']").click();
  await page.locator("button[data-duplicate-policy='discard']").click();

  await page.locator("#confirm-import-btn").click();
  await expect(page.locator("#import-modal")).toBeHidden();
  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:\s*N555ZZ/);
  await expect(page.locator("#active-aircraft-title")).toContainText("Cessna 182T");
  await expect(page.locator("#total-flights")).toHaveText("2");
  await expect(page.locator("#total-hours")).toHaveText("2.2");
  await expect(page.locator("#flight-table tr")).toHaveCount(2);

  await page.locator("#open-import-btn").click();
  await page.locator("#import-file").setInputFiles(foreflightSampleCsv);
  await page.locator("button[data-aircraft-policy='add']").click();
  await page.locator("button[data-duplicate-policy='discard']").click();
  await page.locator("#confirm-import-btn").click();

  await expect(page.locator("#import-error")).toContainText("no entries were applied");
  await expect(page.locator("#total-flights")).toHaveText("2");
});

test("time period filter defaults to last 30 days and preserves all-time totals", async ({ page }) => {
  await addAircraft(page, {
    manufacturer: "Cessna",
    model: "182T",
    registration: "N111AA",
    fromEmptyState: true,
  });

  const recentDate = formatDateOffset(-5);
  const oldDate = formatDateOffset(-120);

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill(recentDate);
  await page.locator("#departure").fill("KSDL");
  await page.locator("#arrival").fill("KFFZ");
  await page.locator("#hobbs-start").fill("10.0");
  await page.locator("#hobbs-end").fill("11.0");
  await page.locator("#save-btn").click();

  await openAddFlightPanel(page);
  await page.locator("#flight-date").fill(oldDate);
  await page.locator("#departure").fill("KFFZ");
  await page.locator("#arrival").fill("KSDL");
  await page.locator("#hobbs-start").fill("11.0");
  await page.locator("#hobbs-end").fill("12.5");
  await page.locator("#save-btn").click();

  await expect(page.locator("#total-flights-all")).toHaveText("2");
  await expect(page.locator("#total-hours-all")).toHaveText("2.5");
  await expect(page.locator("#total-flights")).toHaveText("1");
  await expect(page.locator("#total-hours")).toHaveText("1.0");
  await expect(page.locator("#flight-table tr")).toHaveCount(1);

  await page.locator("#flight-period-filter").selectOption("all");
  await expect(page.locator("#total-flights")).toHaveText("2");
  await expect(page.locator("#total-hours")).toHaveText("2.5");
  await expect(page.locator("#flight-table tr")).toHaveCount(2);
});

test("import modal dismisses with close button, escape, and backdrop click", async ({ page }) => {
  await page.locator("#open-import-btn").click();
  await expect(page.locator("#import-modal")).toBeVisible();
  await page.locator("#close-import-modal-btn").click();
  await expect(page.locator("#import-modal")).toBeHidden();

  await page.locator("#open-import-btn").click();
  await expect(page.locator("#import-modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#import-modal")).toBeHidden();

  await page.locator("#open-import-btn").click();
  await expect(page.locator("#import-modal")).toBeVisible();
  await page.locator("#import-modal").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("#import-modal")).toBeHidden();
});

test("json import auto-detects format and imports entries", async ({ page }) => {
  const flightJson = JSON.stringify([
    {
      date: "2026-03-01",
      aircraftId: "N700JJ",
      departure: "KSDL",
      arrival: "KFFZ",
      hobbsStart: 1.0,
      hobbsEnd: 2.0,
      notes: "JSON import one",
    },
    {
      date: "2026-03-02",
      aircraftId: "N700JJ",
      departure: "KFFZ",
      arrival: "KSDL",
      totalTime: 1.5,
      notes: "JSON import two",
    },
    {
      date: "2026-03-03",
      departure: "KFFZ",
      arrival: "KSDL",
      notes: "Missing aircraft should be skipped",
    },
  ]);

  await page.locator("#open-import-btn").click();
  await page.locator("#import-file").setInputFiles({
    name: "pilotpal-import.json",
    mimeType: "application/json",
    buffer: Buffer.from(flightJson, "utf8"),
  });
  await expect(page.locator(".staged-file-name")).toContainText("pilotpal-import.json");
  await expect(page.locator("#import-parse-summary")).toContainText("3 rows staged");
  await expect(page.locator("#import-preview-head")).toContainText("aircraftId");
  await expect(page.locator("#import-preview-body tr.skipped")).toHaveCount(1);
  await page.locator("button[data-aircraft-policy='add']").click();
  await page.locator("button[data-duplicate-policy='replace']").click();
  await page.locator("#confirm-import-btn").click();

  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:\s*N700JJ/);
  await expect(page.locator("#total-flights")).toHaveText("2");
  await expect(page.locator("#total-hours")).toHaveText("2.5");
});

test("import ask policies prompt and allow discarding unknown aircraft and duplicates", async ({ page }) => {
  await page.locator("#open-import-btn").click();
  await page.locator("#import-file").setInputFiles(foreflightSampleCsv);
  await page.locator("button[data-aircraft-policy='ask']").click();
  await page.locator("button[data-duplicate-policy='replace']").click();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.locator("#confirm-import-btn").click();
  await expect(page.locator("#import-error")).toContainText("no entries were applied");
  await expect(page.locator("#total-flights")).toHaveText("0");

  await page.locator("button[data-aircraft-policy='ask']").click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#confirm-import-btn").click();
  await expect(page.locator("#import-modal")).toBeHidden();
  await expect(page.locator("#total-flights")).toHaveText("2");

  await page.locator("#open-import-btn").click();
  await page.locator("#import-file").setInputFiles(foreflightSampleCsv);
  await page.locator("button[data-aircraft-policy='add']").click();
  await page.locator("button[data-duplicate-policy='ask']").click();
  let duplicatePrompts = 0;
  page.on("dialog", async (dialog) => {
    duplicatePrompts += 1;
    await dialog.dismiss();
  });
  await page.locator("#confirm-import-btn").click();
  await expect(page.locator("#import-error")).toContainText("no entries were applied");
  await expect(page.locator("#total-flights")).toHaveText("2");
  expect(duplicatePrompts).toBeGreaterThanOrEqual(2);
});

test("import supports staging multiple files and processes them sequentially", async ({ page }) => {
  const jsonOne = JSON.stringify([
    {
      date: "2026-03-11",
      aircraftId: "N800MM",
      departure: "KSDL",
      arrival: "KFFZ",
      totalTime: 1.0,
    },
  ]);
  const jsonTwo = JSON.stringify([
    {
      date: "2026-03-12",
      aircraftId: "N800MM",
      departure: "KFFZ",
      arrival: "KSDL",
      totalTime: 1.4,
    },
  ]);

  await page.locator("#open-import-btn").click();
  await page.locator("#import-file").setInputFiles([
    { name: "import-one.json", mimeType: "application/json", buffer: Buffer.from(jsonOne, "utf8") },
    { name: "import-two.json", mimeType: "application/json", buffer: Buffer.from(jsonTwo, "utf8") },
  ]);

  await expect(page.locator(".staged-file")).toHaveCount(2);
  await expect(page.locator("#import-preview-view")).toBeVisible();
  await expect(page.locator("#confirm-import-btn")).toHaveText("Import");
  await page.locator("#confirm-import-btn").click();

  await expect(page.locator("#import-modal")).toBeHidden();
  await expect(page.locator("#aircraft-menu-button")).toHaveText(/Aircraft:\s*N800MM/);
  await expect(page.locator("#total-flights-all")).toHaveText("2");
  await expect(page.locator("#total-hours-all")).toHaveText("2.4");
});

async function openAircraftMenu(page) {
  await page.locator("#aircraft-menu-button").click();
  await expect(page.locator("#aircraft-menu")).toBeVisible();
}

async function openAddFlightPanel(page) {
  if (await page.locator("#add-flight-panel").isHidden()) {
    await page.locator("#toggle-flight-form-btn").click();
  }
  await expect(page.locator("#add-flight-panel")).toBeVisible();
}

async function addAircraft(page, { manufacturer, model, registration, fromEmptyState = false }) {
  if (fromEmptyState) {
    await page.locator("#add-first-aircraft-btn").click();
  } else {
    await openAircraftMenu(page);
    await page.locator('#aircraft-menu-items button[data-action="__NEW__"]').click();
  }

  await expect(page.locator("#new-aircraft-panel")).toBeVisible();
  await page.locator("#new-aircraft-manufacturer").fill(manufacturer);
  await page.locator("#new-aircraft-model").fill(model);
  await page.locator("#new-aircraft-registration").fill(registration);
  await page.locator("#new-aircraft-form button[type='submit']").click();

  await expect(page.locator("#new-aircraft-panel")).toBeHidden();
  await expect(page.locator("#aircraft-menu-button")).toHaveText(new RegExp(`Aircraft:\\s*${registration}`));
}

async function selectAircraft(page, registration) {
  await openAircraftMenu(page);
  await page
    .locator('#aircraft-menu-items button[data-action="select"]')
    .filter({ hasText: registration })
    .first()
    .click();
  await expect(page.locator("#aircraft-menu-button")).toHaveText(new RegExp(`Aircraft:\\s*${registration}`));
}

function formatDateOffset(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
