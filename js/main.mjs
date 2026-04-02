import {
  angularDifference,
  escapeHtml,
  formatDateOrDash,
  formatOptionalNumber,
  formatOptionalQuantity,
  formatRange,
  isHeading,
  maxDate,
  maxNumeric,
  normalizeDateValue,
  normalizeTextValue,
  readOptionalNumber,
  roundOptionalTenth,
  roundTenth,
} from "./utils.mjs";
import {
  clearAllData,
  loadAircraftContext,
  loadAircraftProfiles,
  loadFlights,
  loadVorChecks,
  normalizeFlight,
  persistAircraftContext,
  persistAircraftProfiles,
  persistFlights,
  persistVorChecks,
} from "./storage.mjs";
import { createAircraftMenuController } from "./aircraftMenu.mjs";

const form = document.getElementById("flight-form");
const tableBody = document.getElementById("flight-table");
const totalFlightsEl = document.getElementById("total-flights");
const totalHoursEl = document.getElementById("total-hours");
const hours30DaysEl = document.getElementById("hours-30-days");
const fuelTotalEl = document.getElementById("fuel-total");
const oilTotalEl = document.getElementById("oil-total");
const totalFlightsAllEl = document.getElementById("total-flights-all");
const totalHoursAllEl = document.getElementById("total-hours-all");
const fuelTotalAllEl = document.getElementById("fuel-total-all");
const oilTotalAllEl = document.getElementById("oil-total-all");
const selectedPeriodLabelEl = document.getElementById("selected-period-label");
const flightTablePeriodLabelEl = document.getElementById("flight-table-period-label");
const flightPeriodFilterInput = document.getElementById("flight-period-filter");
const errorEl = document.getElementById("form-error");
const importFeedbackEl = document.getElementById("import-feedback");
const exportBtn = document.getElementById("export-json");
const openImportBtn = document.getElementById("open-import-btn");
const clearDataBtn = document.getElementById("clear-data-btn");
const importModal = document.getElementById("import-modal");
const closeImportModalBtn = document.getElementById("close-import-modal-btn");
const browseImportBtn = document.getElementById("browse-import-btn");
const importDropZone = document.getElementById("import-drop-zone");
const importFileInput = document.getElementById("import-file");
const importStagingEl = document.getElementById("import-staging");
const importParseSummaryEl = document.getElementById("import-parse-summary");
const importAircraftPolicyGroup = document.getElementById("import-aircraft-policy-group");
const importDuplicatePolicyGroup = document.getElementById("import-duplicate-policy-group");
const importUploadView = document.getElementById("import-upload-view");
const importPreviewView = document.getElementById("import-preview-view");
const importPreviewHeadEl = document.getElementById("import-preview-head");
const importPreviewBodyEl = document.getElementById("import-preview-body");
const importPreviewTableEl = document.querySelector(".import-preview-wrap table");
const importPreviewWrapEl = document.querySelector(".import-preview-wrap");
const importErrorEl = document.getElementById("import-error");
const confirmImportBtn = document.getElementById("confirm-import-btn");
const cancelImportReviewBtn = document.getElementById("cancel-import-review-btn");
const dateInput = document.getElementById("flight-date");
const airportList = document.getElementById("airport-list");
const hobbsStartInput = document.getElementById("hobbs-start");
const hobbsEndInput = document.getElementById("hobbs-end");
const tachStartInput = document.getElementById("tach-start");
const tachEndInput = document.getElementById("tach-end");
const fuelAddedInput = document.getElementById("fuel-added");
const oilAddedInput = document.getElementById("oil-added");
const saveBtn = document.getElementById("save-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const addFlightPanelEl = document.getElementById("add-flight-panel");
const toggleFlightFormBtn = document.getElementById("toggle-flight-form-btn");
const aircraftMenuButton = document.getElementById("aircraft-menu-button");
const aircraftMenu = document.getElementById("aircraft-menu");
const aircraftMenuItems = document.getElementById("aircraft-menu-items");
const reportsMenuButton = document.getElementById("reports-menu-button");
const hamburgerMenuButton = document.getElementById("hamburger-menu-button");
const newAircraftPanel = document.getElementById("new-aircraft-panel");
const newAircraftForm = document.getElementById("new-aircraft-form");
const newAircraftManufacturerInput = document.getElementById("new-aircraft-manufacturer");
const newAircraftModelInput = document.getElementById("new-aircraft-model");
const newAircraftRegistrationInput = document.getElementById("new-aircraft-registration");
const cancelNewAircraftBtn = document.getElementById("cancel-new-aircraft-btn");
const newAircraftErrorEl = document.getElementById("new-aircraft-error");
const activeAircraftTitleEl = document.getElementById("active-aircraft-title");
const activeAircraftSubtitleEl = document.getElementById("active-aircraft-subtitle");
const addFirstAircraftBtn = document.getElementById("add-first-aircraft-btn");
const deleteAircraftBtn = document.getElementById("delete-aircraft-btn");
const aircraftSummaryEmptyEl = document.getElementById("aircraft-summary-empty");
const aircraftSummaryContentEl = document.getElementById("aircraft-summary-content");
const snapCurrentHobbsEl = document.getElementById("snap-current-hobbs");
const snapCurrentTachEl = document.getElementById("snap-current-tach");
const snapLastVorEl = document.getElementById("snap-last-vor");
const snapLastAnnualEl = document.getElementById("snap-last-annual");
const snapEltCheckEl = document.getElementById("snap-elt-check");
const aircraftProfileForm = document.getElementById("aircraft-profile-form");
const profileLastAnnualInput = document.getElementById("profile-last-annual");
const profileEltCheckInput = document.getElementById("profile-elt-check");
const profileLastTransponderInput = document.getElementById("profile-last-transponder");
const profileLastPitotStaticInput = document.getElementById("profile-last-pitot-static");
const aircraftProfileErrorEl = document.getElementById("aircraft-profile-error");

const vorForm = document.getElementById("vor-form");
const vorTableBody = document.getElementById("vor-table");
const vorErrorEl = document.getElementById("vor-form-error");
const vorDateInput = document.getElementById("vor-date");
const vorMethodInput = document.getElementById("vor-method");
const vorReferenceInput = document.getElementById("vor-reference");
const vorObsInput = document.getElementById("vor-obs");
const vorIndicationInput = document.getElementById("vor-indication");
const vorErrorInput = document.getElementById("vor-error");
const vorNotesInput = document.getElementById("vor-notes");
const saveVorBtn = document.getElementById("save-vor-btn");
const cancelVorEditBtn = document.getElementById("cancel-vor-edit-btn");

let flights = loadFlights();
let vorChecks = loadVorChecks();
let aircraftProfiles = loadAircraftProfiles();
let editingFlightId = null;
let editingVorId = null;
let currentAircraftContext = loadAircraftContext();
let importPreview = null;
let stagedImportFiles = [];
let selectedImportPreview = null;
let selectedImportStats = null;
let selectedDuplicatePolicy = "replace";
let selectedAircraftPolicy = "add";
let selectedFlightPeriod = "30d";
const isDebugMode = new URLSearchParams(window.location.search).get("debug") === "1"
  || localStorage.getItem("pilotpal-debug") === "1";

if (isDebugMode) {
  clearDataBtn.classList.remove("hidden");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  errorEl.textContent = "";

  const flight = readFlightForm();
  if (!flight) {
    return;
  }

  if (editingFlightId) {
    flights = flights.map((existing) => (existing.id === editingFlightId ? { ...flight, id: editingFlightId } : existing));
  } else {
    flights.push(flight);
  }
  flights.sort((a, b) => new Date(b.date) - new Date(a.date));
  persistFlights(flights);
  renderApp();
  resetFlightFormState();
});

vorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  vorErrorEl.textContent = "";

  const check = readVorForm();
  if (!check) {
    return;
  }

  if (editingVorId) {
    vorChecks = vorChecks.map((existing) => (existing.id === editingVorId ? { ...check, id: editingVorId } : existing));
  } else {
    vorChecks.push(check);
  }
  vorChecks.sort((a, b) => new Date(b.date) - new Date(a.date));
  persistVorChecks(vorChecks);
  renderApp();
  resetVorFormState();
});

exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(flights, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ga-flight-log.json";
  link.click();
  URL.revokeObjectURL(url);
});

openImportBtn.addEventListener("click", () => {
  openImportModal();
});

cancelImportReviewBtn.addEventListener("click", () => {
  closeImportModal();
});

closeImportModalBtn.addEventListener("click", () => {
  closeImportModal();
});

importModal.addEventListener("click", (event) => {
  if (event.target === importModal) {
    closeImportModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !importModal.classList.contains("hidden")) {
    closeImportModal();
  }
});

browseImportBtn.addEventListener("click", () => {
  importFileInput.click();
});

importFileInput.addEventListener("change", async () => {
  const files = Array.from(importFileInput.files || []);
  if (files.length === 0) {
    return;
  }
  await addStagedImportFiles(files);
  importFileInput.value = "";
});

importDropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  importDropZone.classList.add("drag-over");
});

importDropZone.addEventListener("dragleave", () => {
  importDropZone.classList.remove("drag-over");
});

importDropZone.addEventListener("drop", async (event) => {
  event.preventDefault();
  importDropZone.classList.remove("drag-over");
  const files = Array.from(event.dataTransfer?.files || []);
  if (files.length === 0) {
    return;
  }
  await addStagedImportFiles(files);
});

importStagingEl.addEventListener("click", (event) => {
  const removeButton = event.target.closest("button[data-remove-staged-file]");
  if (!removeButton) {
    return;
  }
  const index = Number(removeButton.dataset.removeStagedFile);
  if (!Number.isInteger(index) || index < 0 || index >= stagedImportFiles.length) {
    return;
  }
  stagedImportFiles.splice(index, 1);
  recomputeStagedPreviewState();
});

importDuplicatePolicyGroup.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-duplicate-policy]");
  if (!button) {
    return;
  }
  selectedDuplicatePolicy = button.dataset.duplicatePolicy;
  updateSegmentedSelection(importDuplicatePolicyGroup, "data-duplicate-policy", selectedDuplicatePolicy);
});

importAircraftPolicyGroup.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-aircraft-policy]");
  if (!button) {
    return;
  }
  selectedAircraftPolicy = button.dataset.aircraftPolicy;
  updateSegmentedSelection(importAircraftPolicyGroup, "data-aircraft-policy", selectedAircraftPolicy);
});

confirmImportBtn.addEventListener("click", async () => {
  if (stagedImportFiles.length === 0) {
    importErrorEl.textContent = "No import files are staged.";
    return;
  }

  try {
    importPreview = await buildImportPreview({
      stagedFiles: stagedImportFiles,
      aircraftPolicy: selectedAircraftPolicy,
      duplicatePolicy: selectedDuplicatePolicy,
    });
  } catch (error) {
    importPreview = null;
    importErrorEl.textContent = `Import failed: ${error.message}`;
    return;
  }

  const result = applyImportPreview(importPreview);
  if (result.importedCount === 0) {
    importErrorEl.textContent = result.message || "No entries were imported.";
    return;
  }

  closeImportModal();
  importFeedbackEl.textContent = `Imported ${result.importedCount} flight${result.importedCount === 1 ? "" : "s"}.`;
});

clearDataBtn.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Clear all local data? This removes all aircraft, flights, VOR checks, and profile details.",
  );
  if (!confirmed) {
    return;
  }

  flights = [];
  vorChecks = [];
  aircraftProfiles = {};
  currentAircraftContext = null;
  editingFlightId = null;
  editingVorId = null;

  clearAllData();

  hideNewAircraftPanel();
  closeImportModal();
  resetFlightFormState();
  resetVorFormState();
  renderApp();
  errorEl.textContent = "All data cleared.";
  importFeedbackEl.textContent = "";
  vorErrorEl.textContent = "";
  aircraftProfileErrorEl.textContent = "";
});

tableBody.addEventListener("click", (event) => {
  const editButton = event.target.closest("button[data-edit-id]");
  if (editButton) {
    startFlightEdit(editButton.dataset.editId);
    return;
  }

  const deleteButton = event.target.closest("button[data-delete-id]");
  if (!deleteButton) {
    return;
  }
  if (editingFlightId === deleteButton.dataset.deleteId) {
    resetFlightFormState();
  }
  flights = flights.filter((flight) => flight.id !== deleteButton.dataset.deleteId);
  persistFlights(flights);
  renderApp();
  setStartingTimesFromHistory();
});

vorTableBody.addEventListener("click", (event) => {
  const editButton = event.target.closest("button[data-vor-edit-id]");
  if (editButton) {
    startVorEdit(editButton.dataset.vorEditId);
    return;
  }

  const deleteButton = event.target.closest("button[data-vor-delete-id]");
  if (!deleteButton) {
    return;
  }
  if (editingVorId === deleteButton.dataset.vorDeleteId) {
    resetVorFormState();
  }
  vorChecks = vorChecks.filter((check) => check.id !== deleteButton.dataset.vorDeleteId);
  persistVorChecks(vorChecks);
  renderApp();
});

cancelEditBtn.addEventListener("click", () => {
  resetFlightFormState();
});

toggleFlightFormBtn.addEventListener("click", () => {
  const willShow = addFlightPanelEl.classList.contains("hidden");
  addFlightPanelEl.classList.toggle("hidden", !willShow);
  toggleFlightFormBtn.textContent = willShow ? "Hide Flight Form" : "Add Flight...";
});

cancelVorEditBtn.addEventListener("click", () => {
  resetVorFormState();
});

flightPeriodFilterInput.addEventListener("change", () => {
  selectedFlightPeriod = flightPeriodFilterInput.value || "30d";
  renderApp();
});

const aircraftMenuController = createAircraftMenuController({
  buttonEl: aircraftMenuButton,
  menuEl: aircraftMenu,
  itemsEl: aircraftMenuItems,
  onSelectAircraft: (aircraftId) => {
    currentAircraftContext = aircraftId;
    hideNewAircraftPanel();
    persistAircraftContext(currentAircraftContext);
    renderApp();
    setStartingTimesFromHistory();
  },
  onNewAircraft: () => {
    showNewAircraftPanel();
    renderApp();
  },
  getAircraftLabel: (profile) => [profile.manufacturer, profile.model].filter(Boolean).join(" "),
});

reportsMenuButton.addEventListener("click", () => {
  window.alert("Reports are coming soon.");
});

hamburgerMenuButton.addEventListener("click", () => {
  window.alert("Menu is coming soon.");
});

newAircraftForm.addEventListener("submit", (event) => {
  event.preventDefault();
  newAircraftErrorEl.textContent = "";

  const manufacturer = newAircraftManufacturerInput.value.trim();
  const model = newAircraftModelInput.value.trim();
  const registration = newAircraftRegistrationInput.value.trim().toUpperCase();

  if (!manufacturer || !model || !registration) {
    newAircraftErrorEl.textContent = "Manufacturer, model, and registration are required.";
    return;
  }

  if (!aircraftProfiles[registration]) {
    aircraftProfiles[registration] = {
      lastAnnual: null,
      eltCheck: null,
      lastTransponder: null,
      lastPitotStatic: null,
    };
  }

  aircraftProfiles[registration] = {
    ...aircraftProfiles[registration],
    manufacturer,
    model,
    registration,
  };

  persistAircraftProfiles(aircraftProfiles);
  currentAircraftContext = registration;
  persistAircraftContext(currentAircraftContext);
  hideNewAircraftPanel();
  renderApp();
  setStartingTimesFromHistory({ force: true });
});

cancelNewAircraftBtn.addEventListener("click", () => {
  hideNewAircraftPanel();
  renderApp();
});

addFirstAircraftBtn.addEventListener("click", () => {
  showNewAircraftPanel();
  renderApp();
});

deleteAircraftBtn.addEventListener("click", () => {
  if (!hasSelectedAircraftContext()) {
    return;
  }

  const aircraftId = currentAircraftContext;
  const confirmed = window.confirm(
    `Delete aircraft ${aircraftId}? This will delete all records for this aircraft, including flights, VOR checks, and aircraft details.`,
  );
  if (!confirmed) {
    return;
  }

  if (editingFlightId && flights.some((flight) => flight.id === editingFlightId && flight.aircraftId === aircraftId)) {
    resetFlightFormState();
  }
  if (editingVorId && vorChecks.some((check) => check.id === editingVorId && check.aircraftId === aircraftId)) {
    resetVorFormState();
  }

  flights = flights.filter((flight) => flight.aircraftId !== aircraftId);
  vorChecks = vorChecks.filter((check) => check.aircraftId !== aircraftId);
  delete aircraftProfiles[aircraftId];

  persistFlights(flights);
  persistVorChecks(vorChecks);
  persistAircraftProfiles(aircraftProfiles);

  const remainingAircraft = getKnownAircraftIds();
  currentAircraftContext = remainingAircraft.length > 0 ? remainingAircraft[0] : null;
  persistAircraftContext(currentAircraftContext);

  hideNewAircraftPanel();
  renderApp();
  setStartingTimesFromHistory({ force: true });
});

aircraftProfileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  aircraftProfileErrorEl.textContent = "";

  if (!hasSelectedAircraftContext()) {
    aircraftProfileErrorEl.textContent = "Select an aircraft before saving profile details.";
    return;
  }

  aircraftProfiles[currentAircraftContext] = {
    ...aircraftProfiles[currentAircraftContext],
    lastAnnual: normalizeDateValue(profileLastAnnualInput.value),
    eltCheck: normalizeDateValue(profileEltCheckInput.value),
    lastTransponder: normalizeDateValue(profileLastTransponderInput.value),
    lastPitotStatic: normalizeDateValue(profileLastPitotStaticInput.value),
  };
  persistAircraftProfiles(aircraftProfiles);
  renderApp();
  aircraftProfileErrorEl.textContent = "Aircraft details saved.";
});

function readFlightForm() {
  const date = dateInput.value;
  const aircraftId = currentAircraftContext;
  const departure = document.getElementById("departure").value.trim().toUpperCase();
  const arrival = document.getElementById("arrival").value.trim().toUpperCase();
  const hobbsStart = readOptionalNumber(hobbsStartInput.value);
  const hobbsEnd = readOptionalNumber(hobbsEndInput.value);
  const tachStart = readOptionalNumber(tachStartInput.value);
  const tachEnd = readOptionalNumber(tachEndInput.value);
  const fuelAdded = readOptionalNumber(fuelAddedInput.value);
  const oilAdded = readOptionalNumber(oilAddedInput.value);
  const notes = document.getElementById("notes").value.trim();

  if (!date || !aircraftId) {
    errorEl.textContent = "Select an aircraft context before saving a flight.";
    return null;
  }

  if ((hobbsStart === null) !== (hobbsEnd === null)) {
    errorEl.textContent = "Enter both Hobbs start and end or leave both blank.";
    return null;
  }

  if ((tachStart === null) !== (tachEnd === null)) {
    errorEl.textContent = "Enter both Tach start and end or leave both blank.";
    return null;
  }

  if (hobbsStart !== null && hobbsEnd !== null && hobbsEnd < hobbsStart) {
    errorEl.textContent = "Hobbs end must be greater than or equal to Hobbs start.";
    return null;
  }

  if (tachStart !== null && tachEnd !== null && tachEnd < tachStart) {
    errorEl.textContent = "Tach end must be greater than or equal to Tach start.";
    return null;
  }

  if ((fuelAdded !== null && fuelAdded < 0) || (oilAdded !== null && oilAdded < 0)) {
    errorEl.textContent = "Fuel and oil added cannot be negative.";
    return null;
  }

  const hobbsDuration = hobbsStart !== null && hobbsEnd !== null ? roundTenth(hobbsEnd - hobbsStart) : null;
  const tachDuration = tachStart !== null && tachEnd !== null ? roundTenth(tachEnd - tachStart) : null;

  return {
    id: editingFlightId || crypto.randomUUID(),
    date,
    aircraftId,
    departure,
    arrival,
    hobbsStart: roundOptionalTenth(hobbsStart),
    hobbsEnd: roundOptionalTenth(hobbsEnd),
    hobbsDuration,
    totalTime: resolveFlightTotalTime({ hobbsDuration, tachDuration }),
    tachStart: roundOptionalTenth(tachStart),
    tachEnd: roundOptionalTenth(tachEnd),
    tachDuration,
    fuelAdded: roundOptionalTenth(fuelAdded),
    oilAdded: roundOptionalTenth(oilAdded),
    notes,
  };
}

function readVorForm() {
  const date = vorDateInput.value;
  const aircraftId = currentAircraftContext;
  const method = vorMethodInput.value.trim();
  const reference = vorReferenceInput.value.trim();
  const obs = readOptionalNumber(vorObsInput.value);
  const indication = readOptionalNumber(vorIndicationInput.value);
  let error = readOptionalNumber(vorErrorInput.value);
  const notes = vorNotesInput.value.trim();

  if (!date || !aircraftId) {
    vorErrorEl.textContent = "Select an aircraft context before saving a VOR check.";
    return null;
  }

  if ((obs !== null && !isHeading(obs)) || (indication !== null && !isHeading(indication))) {
    vorErrorEl.textContent = "OBS and Indication must be between 0 and 359.";
    return null;
  }

  if (error === null && obs !== null && indication !== null) {
    error = roundTenth(angularDifference(obs, indication));
  }
  if (error !== null && error < 0) {
    vorErrorEl.textContent = "Error must be 0 or greater.";
    return null;
  }

  return {
    id: editingVorId || crypto.randomUUID(),
    date,
    aircraftId,
    method: method || "Other",
    reference,
    obs: roundOptionalTenth(obs),
    indication: roundOptionalTenth(indication),
    error: roundOptionalTenth(error),
    notes,
  };
}

function render() {
  renderAutocompletes();
  renderActiveAircraftHeader();
  renderFlightRows();
  renderVorRows();
  renderSummary();
  renderAircraftSnapshot();
}

function renderApp() {
  reconcileAircraftContext();
  render();
}

function renderActiveAircraftHeader() {
  const knownAircraft = getKnownAircraftIds();
  if (!hasSelectedAircraftContext()) {
    activeAircraftTitleEl.textContent = "No Aircraft Selected";
    activeAircraftSubtitleEl.textContent = knownAircraft.length === 0
      ? "Please add an aircraft to get started."
      : "Create or select an aircraft to view and enter records.";
    activeAircraftSubtitleEl.classList.remove("hidden");
    addFirstAircraftBtn.classList.toggle("hidden", knownAircraft.length !== 0);
    deleteAircraftBtn.classList.add("hidden");
    return;
  }

  const profile = aircraftProfiles[currentAircraftContext] || {};
  const descriptor = [profile.manufacturer, profile.model].filter(Boolean).join(" ");
  activeAircraftTitleEl.textContent = descriptor
    ? `${currentAircraftContext} • ${descriptor}`
    : currentAircraftContext;
  activeAircraftSubtitleEl.textContent = "";
  activeAircraftSubtitleEl.classList.add("hidden");
  addFirstAircraftBtn.classList.add("hidden");
  deleteAircraftBtn.classList.remove("hidden");
}

function renderFlightRows() {
  const rows = getFlightsInSelectedPeriod().map((flight) => {
    const route = [flight.departure, flight.arrival].filter(Boolean).join(" → ") || "-";
    const notes = escapeHtml(flight.notes || "-");
    const hobbsRange = formatRange(flight.hobbsStart, flight.hobbsEnd);
    const tachRange = formatRange(flight.tachStart, flight.tachEnd);
    return `
      <tr>
        <td>${escapeHtml(flight.date)}</td>
        <td>${escapeHtml(route)}</td>
        <td>${hobbsRange}</td>
        <td>${tachRange}</td>
        <td>${formatOptionalNumber(flight.hobbsDuration)}</td>
        <td>${formatOptionalNumber(flight.tachDuration)}</td>
        <td>${formatOptionalQuantity(flight.fuelAdded, "gal")}</td>
        <td>${formatOptionalQuantity(flight.oilAdded, "qt")}</td>
        <td>${notes}</td>
        <td>
          <button class="edit-btn" type="button" data-edit-id="${flight.id}">Edit</button>
          <button class="delete-btn" type="button" data-delete-id="${flight.id}">Delete</button>
        </td>
      </tr>
    `;
  });
  tableBody.innerHTML = rows.join("");
}

function renderVorRows() {
  const rows = getVorChecksInContext().map((check) => {
    return `
      <tr>
        <td>${escapeHtml(check.date)}</td>
        <td>${escapeHtml(check.method)}</td>
        <td>${escapeHtml(check.reference || "-")}</td>
        <td>${formatOptionalNumber(check.obs)}</td>
        <td>${formatOptionalNumber(check.indication)}</td>
        <td>${formatOptionalNumber(check.error)}</td>
        <td>${escapeHtml(check.notes || "-")}</td>
        <td>
          <button class="edit-btn" type="button" data-vor-edit-id="${check.id}">Edit</button>
          <button class="delete-btn" type="button" data-vor-delete-id="${check.id}">Delete</button>
        </td>
      </tr>
    `;
  });
  vorTableBody.innerHTML = rows.join("");
}

function renderSummary() {
  const allFlights = getFlightsInContext();
  const selectedFlights = getFlightsInSelectedPeriod();
  const allSummary = summarizeFlights(allFlights);
  const selectedSummary = summarizeFlights(selectedFlights);
  const periodLabel = getSelectedPeriodLabel();

  totalFlightsAllEl.textContent = String(allSummary.flightCount);
  totalHoursAllEl.textContent = allSummary.totalHours.toFixed(1);
  fuelTotalAllEl.textContent = allSummary.totalFuel.toFixed(1);
  oilTotalAllEl.textContent = allSummary.totalOil.toFixed(1);

  totalFlightsEl.textContent = String(selectedSummary.flightCount);
  totalHoursEl.textContent = selectedSummary.totalHours.toFixed(1);
  hours30DaysEl.textContent = selectedSummary.totalHours.toFixed(1);
  fuelTotalEl.textContent = selectedSummary.totalFuel.toFixed(1);
  oilTotalEl.textContent = selectedSummary.totalOil.toFixed(1);
  selectedPeriodLabelEl.textContent = periodLabel;
  flightTablePeriodLabelEl.textContent = periodLabel;
}

function renderAutocompletes() {
  const tails = getKnownAircraftIds();
  aircraftMenuController.render(tails, currentAircraftContext, aircraftProfiles);

  const airports = [
    ...new Set(
      flights.flatMap((flight) => [flight.departure, flight.arrival]).filter(Boolean),
    ),
  ].sort();
  airportList.innerHTML = airports
    .map((airport) => `<option value="${escapeHtml(airport)}"></option>`)
    .join("");
}

function openImportModal() {
  importPreview = null;
  stagedImportFiles = [];
  selectedImportPreview = null;
  selectedImportStats = null;
  selectedDuplicatePolicy = "replace";
  selectedAircraftPolicy = "add";
  importFeedbackEl.textContent = "";
  importErrorEl.textContent = "";
  importUploadView.classList.remove("hidden");
  importPreviewView.classList.add("hidden");
  importPreviewHeadEl.innerHTML = "";
  importPreviewBodyEl.innerHTML = "";
  importStagingEl.classList.add("hidden");
  importStagingEl.innerHTML = "";
  importParseSummaryEl.textContent = "";
  updateSegmentedSelection(importDuplicatePolicyGroup, "data-duplicate-policy", selectedDuplicatePolicy);
  updateSegmentedSelection(importAircraftPolicyGroup, "data-aircraft-policy", selectedAircraftPolicy);
  importFileInput.value = "";
  confirmImportBtn.disabled = true;
  confirmImportBtn.textContent = "Import";
  importModal.classList.remove("hidden");
}

function closeImportModal() {
  importPreview = null;
  stagedImportFiles = [];
  selectedImportPreview = null;
  selectedImportStats = null;
  importErrorEl.textContent = "";
  importUploadView.classList.remove("hidden");
  importPreviewView.classList.add("hidden");
  importPreviewHeadEl.innerHTML = "";
  importPreviewBodyEl.innerHTML = "";
  importStagingEl.classList.add("hidden");
  importStagingEl.innerHTML = "";
  importParseSummaryEl.textContent = "";
  importFileInput.value = "";
  confirmImportBtn.disabled = true;
  confirmImportBtn.textContent = "Import";
  importModal.classList.add("hidden");
}

async function addStagedImportFiles(files) {
  importErrorEl.textContent = "";
  importParseSummaryEl.textContent = "Parsing file…";
  for (const file of files) {
    const content = await file.text();
    const format = resolveImportFormat("auto", file.name, content);
    stagedImportFiles.push({ file, content, format });
  }
  recomputeStagedPreviewState();
}

function recomputeStagedPreviewState() {
  if (stagedImportFiles.length === 0) {
    selectedImportPreview = null;
    selectedImportStats = null;
    importStagingEl.classList.add("hidden");
    importStagingEl.innerHTML = "";
    importParseSummaryEl.textContent = "";
    importPreviewView.classList.add("hidden");
    importPreviewHeadEl.innerHTML = "";
    importPreviewBodyEl.innerHTML = "";
    confirmImportBtn.disabled = true;
    confirmImportBtn.textContent = "Import";
    return;
  }

  selectedImportPreview = buildCombinedRawPreview(stagedImportFiles);
  selectedImportStats = summarizeStagedImportContent(stagedImportFiles);
  importParseSummaryEl.textContent = `${selectedImportStats.rawCount} rows staged`;
  renderStagedFiles();
  importPreviewView.classList.remove("hidden");
  renderImportPreviewTable(selectedImportPreview);
  confirmImportBtn.disabled = selectedImportStats.rawCount <= 0;
  confirmImportBtn.textContent = "Import";
}

function renderStagedFiles() {
  importStagingEl.classList.remove("hidden");
  importStagingEl.innerHTML = stagedImportFiles.map((entry, index) => {
    const label = escapeHtml(entry.file.name);
    const typeLabel = entry.format === "json" ? "JSON" : "CSV";
    return `
      <div class="staged-file">
        <button type="button" class="remove-staged-file" data-remove-staged-file="${index}" aria-label="Remove ${escapeHtml(entry.file.name)}">×</button>
        <div class="staged-file-icon" aria-hidden="true">
          <span class="staged-file-icon-glyph">📄</span>
          <span class="staged-file-icon-type">${typeLabel}</span>
        </div>
        <div class="staged-file-name">${label}</div>
      </div>
    `;
  }).join("");
}

function updateSegmentedSelection(container, attributeName, value) {
  const selector = `button[${attributeName}]`;
  for (const button of container.querySelectorAll(selector)) {
    const isActive = button.getAttribute(attributeName) === value;
    button.classList.toggle("active", isActive);
  }
}

function renderImportPreviewTable(preview) {
  if (!preview) {
    importPreviewHeadEl.innerHTML = "";
    importPreviewBodyEl.innerHTML = "";
    if (importPreviewTableEl) {
      importPreviewTableEl.querySelectorAll("colgroup").forEach((node) => node.remove());
    }
    return;
  }

  importPreviewHeadEl.innerHTML = "";
  importPreviewBodyEl.innerHTML = "";
  const fixedColumnWidth = applyImportPreviewColumnWidths(preview.headers.length);

  if (!preview.suppressHeader) {
    const headRow = document.createElement("tr");
    for (const header of preview.headers) {
      const th = document.createElement("th");
      th.textContent = header;
      setImportPreviewCellWidth(th, fixedColumnWidth);
      headRow.appendChild(th);
    }
    importPreviewHeadEl.appendChild(headRow);
  }

  for (const row of preview.rows) {
    const tr = document.createElement("tr");
    if (row.skipped) {
      tr.classList.add("skipped");
    }
    for (const cell of row.cells) {
      const td = document.createElement("td");
      td.textContent = cell;
      setImportPreviewCellWidth(td, fixedColumnWidth);
      if (/^-?\d+(\.\d+)?$/.test(cell)) {
        td.classList.add("numeric");
      }
      tr.appendChild(td);
    }
    importPreviewBodyEl.appendChild(tr);
  }
}

function applyImportPreviewColumnWidths(columnCount) {
  if (!importPreviewTableEl || !importPreviewWrapEl) {
    return null;
  }
  importPreviewTableEl.querySelectorAll("colgroup").forEach((node) => node.remove());
  const effectiveCount = Math.max(1, columnCount || 1);
  const viewportWidth = importPreviewWrapEl.clientWidth || 600;
  const colWidth = Math.max(1, Math.floor(viewportWidth / 6));
  const colGroup = document.createElement("colgroup");
  for (let index = 0; index < effectiveCount; index += 1) {
    const col = document.createElement("col");
    col.style.width = `${colWidth}px`;
    colGroup.appendChild(col);
  }
  importPreviewTableEl.insertBefore(colGroup, importPreviewTableEl.firstChild);
  return colWidth;
}

function setImportPreviewCellWidth(cell, width) {
  if (!cell || !width) {
    return;
  }
  cell.style.width = `${width}px`;
  cell.style.minWidth = `${width}px`;
  cell.style.maxWidth = `${width}px`;
}

function buildRawImportPreview(content, format) {
  if (format === "json") {
    return buildJsonPreview(content);
  }
  return buildForeFlightCsvPreview(content);
}

function buildCombinedRawPreview(stagedFiles) {
  const previews = stagedFiles.map((entry) => buildRawImportPreview(entry.content, entry.format));
  const headerSet = new Set();
  for (const preview of previews) {
    for (const header of preview.headers) {
      headerSet.add(header);
    }
  }
  const headers = [...headerSet];
  const rows = [];
  for (const preview of previews) {
    for (const row of preview.rows) {
      const mapped = {};
      const cells = Array.isArray(row?.cells) ? row.cells : [];
      preview.headers.forEach((header, index) => {
        mapped[header] = cells[index] || "";
      });
      rows.push({
        cells: headers.map((header) => mapped[header] || ""),
        skipped: Boolean(row.skipped),
      });
    }
  }
  return { headers, rows, suppressHeader: previews.length > 0 && previews.every((preview) => preview.suppressHeader) };
}

function buildJsonPreview(content) {
  const parsed = JSON.parse(content);
  const sourceRows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.flights) ? parsed.flights : [parsed]);
  const rows = sourceRows;
  const firstObject = sourceRows.find((item) => item && typeof item === "object" && !Array.isArray(item));
  const headers = firstObject ? Object.keys(firstObject).slice(0, 12) : ["Value"];
  const normalizedRows = rows.map((item) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      return {
        cells: headers.map((header) => normalizePreviewCell(item[header])),
        skipped: normalizeFlight(item) === null,
      };
    }
    return {
      cells: headers.map((_, index) => (index === 0 ? normalizePreviewCell(item) : "")),
      skipped: true,
    };
  });
  return {
    source: "JSON records",
    headers,
    rows: normalizedRows.length > 0 ? normalizedRows : [{ cells: ["No rows found"], skipped: true }],
  };
}

function buildForeFlightCsvPreview(content) {
  const rows = parseCsv(content);
  if (rows.length === 0) {
    return {
      source: "CSV rows",
      headers: ["Column 1"],
      rows: [{ cells: ["No rows found"], skipped: true }],
    };
  }

  const maxColumns = rows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0);
  const headers = Array.from({ length: Math.max(1, maxColumns) }, (_, index) => `Column ${index + 1}`);
  const previewRows = rows.map((row) => {
    const cells = headers.map((_, columnIndex) => normalizeRawPreviewCell((row || [])[columnIndex]));
    return { cells, skipped: false };
  });

  return {
    source: "CSV rows",
    headers,
    suppressHeader: true,
    rows: previewRows.length > 0 ? previewRows : [{ cells: ["No rows found"], skipped: true }],
  };
}

function buildForeFlightRawFlight(row, headerMap) {
  const hobbsStart = parseOptionalCsvNumber(row[headerMap.hobbsstart]);
  const hobbsEnd = parseOptionalCsvNumber(row[headerMap.hobbsend]);
  const tachStart = parseOptionalCsvNumber(row[headerMap.tachstart]);
  const tachEnd = parseOptionalCsvNumber(row[headerMap.tachend]);
  const totalTime = parseOptionalCsvDuration(row[headerMap.totaltime]);
  const normalizedHobbs = normalizePairFromForeFlight(hobbsStart, hobbsEnd);
  const normalizedTach = normalizePairFromForeFlight(tachStart, tachEnd);
  const route = normalizeCsvCell(row[headerMap.route]);
  const pilotComments = normalizeCsvCell(row[headerMap.pilotcomments]);
  const notes = [pilotComments, route ? `Route: ${route}` : ""].filter(Boolean).join(" | ");

  return {
    date: normalizeCsvCell(row[headerMap.date]),
    aircraftId: normalizeCsvCell(row[headerMap.aircraftid]).toUpperCase(),
    departure: normalizeCsvCell(row[headerMap.from]).toUpperCase(),
    arrival: normalizeCsvCell(row[headerMap.to]).toUpperCase(),
    hobbsStart: normalizedHobbs.start,
    hobbsEnd: normalizedHobbs.end,
    totalTime,
    tachStart: normalizedTach.start,
    tachEnd: normalizedTach.end,
    notes,
  };
}

function summarizeImportContent(content, format) {
  if (format === "json") {
    const parsed = JSON.parse(content);
    const sourceRows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.flights) ? parsed.flights : [parsed]);
    return {
      rawCount: sourceRows.length,
      validCount: sourceRows.length,
      skippedCount: 0,
    };
  }

  const rows = parseCsv(content);
  const rawCount = rows.length;
  return {
    rawCount,
    validCount: rawCount,
    skippedCount: 0,
  };
}

function normalizePreviewCell(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

function normalizeRawPreviewCell(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

function summarizeStagedImportContent(stagedFiles) {
  return stagedFiles.reduce((acc, entry) => {
    const summary = summarizeImportContent(entry.content, entry.format);
    return {
      rawCount: acc.rawCount + summary.rawCount,
      validCount: acc.validCount + summary.validCount,
      skippedCount: acc.skippedCount + summary.skippedCount,
    };
  }, { rawCount: 0, validCount: 0, skippedCount: 0 });
}

async function buildImportPreview({ stagedFiles, aircraftPolicy, duplicatePolicy }) {
  const aggregate = {
    entries: [],
    aircraftMetadata: {},
  };

  for (const staged of stagedFiles) {
    const parsed = staged.format === "json"
      ? parsePilotPalJson(staged.content)
      : parseForeFlightCsv(staged.content);
    aggregate.entries.push(...parsed.entries);
    Object.assign(aggregate.aircraftMetadata, parsed.aircraftMetadata);
  }

  if (aggregate.entries.length === 0) {
    throw new Error("No valid flight rows were found in this file.");
  }

  const knownAircraft = new Set(getKnownAircraftIds());
  const unknownAircraft = [...new Set(aggregate.entries
    .map((entry) => entry.aircraftId)
    .filter((aircraftId) => !knownAircraft.has(aircraftId)))];

  const entriesAfterAircraftPolicy = aircraftPolicy === "discard"
    ? aggregate.entries.filter((entry) => knownAircraft.has(entry.aircraftId))
    : aggregate.entries;

  if (entriesAfterAircraftPolicy.length === 0) {
    throw new Error("No rows remained after applying the additional aircraft policy.");
  }

  const existingKeys = new Set(flights.map((flight) => getFlightDuplicateKey(flight)));
  const duplicateCount = entriesAfterAircraftPolicy.reduce((count, entry) => {
    return count + (existingKeys.has(getFlightDuplicateKey(entry)) ? 1 : 0);
  }, 0);

  const formatLabel = stagedFiles.length === 1
    ? (stagedFiles[0].format === "json" ? "PilotPal JSON" : "ForeFlight CSV")
    : `Mixed (${stagedFiles.length} files)`;
  const summary = [
    `Format: ${formatLabel}.`,
    `Detected ${aggregate.entries.length} valid flight ${aggregate.entries.length === 1 ? "entry" : "entries"}.`,
    `Additional aircraft detected: ${unknownAircraft.length}.`,
    `Entries after aircraft policy: ${entriesAfterAircraftPolicy.length}.`,
    `Duplicates vs existing flights: ${duplicateCount} (policy: ${duplicatePolicy}).`,
  ].join(" ");

  return {
    entries: entriesAfterAircraftPolicy,
    aircraftMetadata: aggregate.aircraftMetadata,
    unknownAircraft,
    aircraftPolicy,
    duplicatePolicy,
    summary,
  };
}

function applyImportPreview(preview) {
  let importedCount = 0;
  let aircraftProfilesChanged = false;
  const nextFlights = [...flights];
  const knownAircraft = new Set(getKnownAircraftIds());
  const unknownAircraftDecisions = new Map();

  for (const entry of preview.entries) {
    if (!knownAircraft.has(entry.aircraftId)) {
      if (preview.aircraftPolicy === "discard") {
        continue;
      }

      if (preview.aircraftPolicy === "ask") {
        if (!unknownAircraftDecisions.has(entry.aircraftId)) {
          const shouldCreate = window.confirm(
            `Aircraft ${entry.aircraftId} is unknown. Create aircraft or discard entries?`,
          );
          unknownAircraftDecisions.set(entry.aircraftId, shouldCreate);
        }
        if (!unknownAircraftDecisions.get(entry.aircraftId)) {
          continue;
        }
      }

      const metadata = preview.aircraftMetadata[entry.aircraftId] || {};
      const existing = aircraftProfiles[entry.aircraftId];
      if (!existing) {
        aircraftProfiles[entry.aircraftId] = {
          lastAnnual: null,
          eltCheck: null,
          lastTransponder: null,
          lastPitotStatic: null,
          manufacturer: normalizeTextValue(metadata.manufacturer),
          model: normalizeTextValue(metadata.model),
          registration: entry.aircraftId,
        };
        aircraftProfilesChanged = true;
      }
      knownAircraft.add(entry.aircraftId);
    }

    const duplicateIndex = nextFlights.findIndex((existing) => {
      return getFlightDuplicateKey(existing) === getFlightDuplicateKey(entry);
    });

    if (duplicateIndex >= 0) {
      if (preview.duplicatePolicy === "discard") {
        continue;
      }
      if (preview.duplicatePolicy === "ask") {
        const route = [entry.departure, entry.arrival].filter(Boolean).join(" → ") || "-";
        const replace = window.confirm(`Replace duplicate flight ${entry.date} ${entry.aircraftId} ${route}?`);
        if (!replace) {
          continue;
        }
      }

      const existing = nextFlights[duplicateIndex];
      nextFlights[duplicateIndex] = { ...entry, id: existing.id };
      importedCount += 1;
      continue;
    }

    nextFlights.push(entry);
    importedCount += 1;
  }

  if (importedCount === 0) {
    return {
      importedCount,
      message: "Import completed, but no entries were applied based on your duplicate settings.",
    };
  }

  flights = nextFlights.sort((a, b) => new Date(b.date) - new Date(a.date));
  persistFlights(flights);
  if (aircraftProfilesChanged) {
    persistAircraftProfiles(aircraftProfiles);
  }
  renderApp();
  setStartingTimesFromHistory({ force: true });

  return { importedCount };
}

function resolveImportFormat(selectedFormat, filename, content) {
  if (selectedFormat === "json") {
    return "json";
  }
  if (selectedFormat === "foreflight-csv") {
    return "foreflight-csv";
  }
  const loweredName = (filename || "").toLowerCase();
  const trimmed = content.trimStart();
  if (loweredName.endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return "json";
  }
  return "foreflight-csv";
}

function parsePilotPalJson(content) {
  const parsed = JSON.parse(content);
  const flightsArray = Array.isArray(parsed) ? parsed : parsed?.flights;
  if (!Array.isArray(flightsArray)) {
    throw new Error("JSON import expects an array of flights or an object with a flights array.");
  }
  return {
    entries: flightsArray.map(normalizeFlight).filter(Boolean),
    aircraftMetadata: {},
  };
}

function parseForeFlightCsv(content) {
  const rows = parseCsv(content);
  const aircraftMetadata = extractForeFlightAircraftMetadata(rows);
  const entries = extractForeFlightFlights(rows).map(normalizeFlight).filter(Boolean);

  return {
    entries,
    aircraftMetadata,
  };
}

function extractForeFlightAircraftMetadata(rows) {
  const map = {};
  const markerIndex = rows.findIndex((row) => normalizeCsvCell(row[0]).toLowerCase().startsWith("aircraft table"));
  if (markerIndex < 0 || markerIndex + 1 >= rows.length) {
    return map;
  }

  const headers = rows[markerIndex + 1].map((value) => normalizeCsvCell(value));
  const headerMap = toHeaderIndexMap(headers);
  for (let index = markerIndex + 2; index < rows.length; index += 1) {
    const row = rows[index];
    const firstCell = normalizeCsvCell(row[0]);
    if (!firstCell) {
      break;
    }
    const aircraftId = normalizeCsvCell(row[headerMap.aircraftid]).toUpperCase();
    if (!aircraftId) {
      continue;
    }
    map[aircraftId] = {
      manufacturer: normalizeCsvCell(row[headerMap.make]),
      model: normalizeCsvCell(row[headerMap.model]),
    };
  }

  return map;
}

function extractForeFlightFlights(rows) {
  const markerIndex = rows.findIndex((row) => normalizeCsvCell(row[0]).toLowerCase().startsWith("flights table"));
  if (markerIndex < 0 || markerIndex + 1 >= rows.length) {
    throw new Error("Could not find the Flights Table in this CSV.");
  }

  const headers = rows[markerIndex + 1].map((value) => normalizeCsvCell(value));
  const headerMap = toHeaderIndexMap(headers);
  if (headerMap.date === undefined || headerMap.aircraftid === undefined) {
    throw new Error("Flights Table is missing required Date/AircraftID headers.");
  }

  const flightsFromCsv = [];
  for (let index = markerIndex + 2; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row || row.length === 0) {
      continue;
    }

    const date = normalizeCsvCell(row[headerMap.date]);
    const aircraftId = normalizeCsvCell(row[headerMap.aircraftid]).toUpperCase();
    if (!date && !aircraftId) {
      continue;
    }
    if (!date || !aircraftId) {
      continue;
    }

    flightsFromCsv.push({
      id: crypto.randomUUID(),
      ...buildForeFlightRawFlight(row, headerMap),
    });
  }

  return flightsFromCsv;
}

function normalizePairFromForeFlight(start, end) {
  if (start === 0 && end === 0) {
    return { start: null, end: null };
  }
  return { start, end };
}

function parseOptionalCsvNumber(value) {
  const normalized = normalizeCsvCell(value);
  if (!normalized) {
    return null;
  }
  return readOptionalNumber(normalized);
}

function parseOptionalCsvDuration(value) {
  const normalized = normalizeCsvCell(value);
  if (!normalized) {
    return null;
  }

  const numeric = readOptionalNumber(normalized);
  if (numeric !== null) {
    return numeric;
  }

  const match = normalized.match(/^(\d{1,2}):([0-5]\d)$/);
  if (!match) {
    return null;
  }
  return Number(match[1]) + Number(match[2]) / 60;
}

function resolveFlightTotalTime(flight) {
  if (flight.totalTime !== null && flight.totalTime !== undefined) {
    return flight.totalTime;
  }
  if (flight.hobbsDuration !== null && flight.hobbsDuration !== undefined) {
    return flight.hobbsDuration;
  }
  if (flight.tachDuration !== null && flight.tachDuration !== undefined) {
    return flight.tachDuration;
  }
  return 0;
}

function normalizeCsvCell(value) {
  return String(value || "").trim();
}

function toHeaderIndexMap(headers) {
  const headerMap = {};
  headers.forEach((header, index) => {
    const normalized = header.toLowerCase().replace(/\s+/g, "").replace(/[()]/g, "");
    if (normalized) {
      headerMap[normalized] = index;
    }
  });
  return headerMap;
}

function parseCsv(content) {
  const rows = [];
  let row = [];
  let cell = "";
  let index = 0;
  let inQuotes = false;

  while (index < content.length) {
    const char = content[index];
    const next = content[index + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"';
        index += 2;
        continue;
      }
      if (char === '"') {
        inQuotes = false;
        index += 1;
        continue;
      }
      cell += char;
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === ",") {
      row.push(cell);
      cell = "";
      index += 1;
      continue;
    }
    if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      index += 1;
      continue;
    }
    if (char === "\r") {
      index += 1;
      continue;
    }

    cell += char;
    index += 1;
  }

  if (cell || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function getFlightDuplicateKey(flight) {
  const toNumberKey = (value) => (value === null ? "" : Number(value).toFixed(1));
  return [
    flight.date || "",
    flight.aircraftId || "",
    flight.departure || "",
    flight.arrival || "",
    toNumberKey(flight.hobbsStart),
    toNumberKey(flight.hobbsEnd),
    toNumberKey(flight.tachStart),
    toNumberKey(flight.tachEnd),
  ].join("|");
}

function setDefaultDate() {
  dateInput.valueAsDate = new Date();
}

function setVorDefaultDate() {
  vorDateInput.valueAsDate = new Date();
}

function setStartingTimesFromHistory(options = {}) {
  const { force = false } = options;
  const scope = getFlightsInContext();
  const highestHobbsEnd = scope.reduce((max, flight) => {
    return flight.hobbsEnd !== null ? Math.max(max, flight.hobbsEnd) : max;
  }, Number.NEGATIVE_INFINITY);
  const highestTachEnd = scope.reduce((max, flight) => {
    return flight.tachEnd !== null ? Math.max(max, flight.tachEnd) : max;
  }, Number.NEGATIVE_INFINITY);

  if (Number.isFinite(highestHobbsEnd) && (force || !hobbsStartInput.value)) {
    hobbsStartInput.value = highestHobbsEnd.toFixed(1);
  }
  if (Number.isFinite(highestTachEnd) && (force || !tachStartInput.value)) {
    tachStartInput.value = highestTachEnd.toFixed(1);
  }
  if (force) {
    hobbsEndInput.value = "";
    tachEndInput.value = "";
  }
}

function resetFlightFormState() {
  editingFlightId = null;
  saveBtn.textContent = "Save Flight";
  cancelEditBtn.classList.add("hidden");
  form.reset();
  setDefaultDate();
  setStartingTimesFromHistory({ force: true });
}

function startFlightEdit(flightId) {
  const flight = flights.find((entry) => entry.id === flightId);
  if (!flight) {
    return;
  }

  addFlightPanelEl.classList.remove("hidden");
  toggleFlightFormBtn.textContent = "Hide Flight Form";
  editingFlightId = flight.id;
  saveBtn.textContent = "Update Flight";
  cancelEditBtn.classList.remove("hidden");
  errorEl.textContent = "";

  dateInput.value = flight.date;
  document.getElementById("departure").value = flight.departure;
  document.getElementById("arrival").value = flight.arrival;
  hobbsStartInput.value = flight.hobbsStart === null ? "" : flight.hobbsStart.toFixed(1);
  hobbsEndInput.value = flight.hobbsEnd === null ? "" : flight.hobbsEnd.toFixed(1);
  tachStartInput.value = flight.tachStart === null ? "" : flight.tachStart.toFixed(1);
  tachEndInput.value = flight.tachEnd === null ? "" : flight.tachEnd.toFixed(1);
  fuelAddedInput.value = flight.fuelAdded === null ? "" : flight.fuelAdded.toFixed(1);
  oilAddedInput.value = flight.oilAdded === null ? "" : flight.oilAdded.toFixed(1);
  document.getElementById("notes").value = flight.notes;
}

function resetVorFormState() {
  editingVorId = null;
  saveVorBtn.textContent = "Save VOR Check";
  cancelVorEditBtn.classList.add("hidden");
  vorForm.reset();
  setVorDefaultDate();
  vorMethodInput.value = "VOT";
}

function startVorEdit(vorId) {
  const check = vorChecks.find((entry) => entry.id === vorId);
  if (!check) {
    return;
  }

  editingVorId = check.id;
  saveVorBtn.textContent = "Update VOR Check";
  cancelVorEditBtn.classList.remove("hidden");
  vorErrorEl.textContent = "";

  vorDateInput.value = check.date;
  vorMethodInput.value = check.method;
  vorReferenceInput.value = check.reference;
  vorObsInput.value = check.obs === null ? "" : check.obs.toFixed(1);
  vorIndicationInput.value = check.indication === null ? "" : check.indication.toFixed(1);
  vorErrorInput.value = check.error === null ? "" : check.error.toFixed(1);
  vorNotesInput.value = check.notes;
}

function getFlightsInContext() {
  if (!hasSelectedAircraftContext()) {
    return [];
  }
  return flights.filter((flight) => flight.aircraftId === currentAircraftContext);
}

function getFlightsInSelectedPeriod() {
  const scopedFlights = getFlightsInContext();
  const range = getSelectedPeriodRange();
  if (!range) {
    return scopedFlights;
  }

  const { start, end } = range;
  return scopedFlights.filter((flight) => {
    const flightDate = parseDateOnly(flight.date);
    return flightDate >= start && flightDate <= end;
  });
}

function getVorChecksInContext() {
  if (!hasSelectedAircraftContext()) {
    return [];
  }
  return vorChecks.filter((check) => check.aircraftId === currentAircraftContext);
}

function summarizeFlights(items) {
  return {
    flightCount: items.length,
    totalHours: items.reduce((sum, flight) => sum + resolveFlightTotalTime(flight), 0),
    totalFuel: items.reduce((sum, flight) => sum + (flight.fuelAdded ?? 0), 0),
    totalOil: items.reduce((sum, flight) => sum + (flight.oilAdded ?? 0), 0),
  };
}

function getSelectedPeriodLabel() {
  switch (selectedFlightPeriod) {
    case "7d":
      return "Last 7 days";
    case "30d":
      return "Last 30 days";
    case "90d":
      return "Last 90 days";
    case "365d":
      return "Last 365 days";
    case "ytd":
      return "Year to date";
    case "all":
      return "All time";
    default:
      return "Last 30 days";
  }
}

function getSelectedPeriodRange() {
  const now = startOfDay(new Date());
  const end = endOfDay(now);
  switch (selectedFlightPeriod) {
    case "7d": {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      return { start: startOfDay(start), end };
    }
    case "30d": {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return { start: startOfDay(start), end };
    }
    case "90d": {
      const start = new Date(now);
      start.setDate(start.getDate() - 89);
      return { start: startOfDay(start), end };
    }
    case "365d": {
      const start = new Date(now);
      start.setDate(start.getDate() - 364);
      return { start: startOfDay(start), end };
    }
    case "ytd": {
      const start = new Date(now.getFullYear(), 0, 1);
      return { start: startOfDay(start), end };
    }
    case "all":
      return null;
    default: {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return { start: startOfDay(start), end };
    }
  }
}

function parseDateOnly(value) {
  const [year, month, day] = String(value).split("-").map((part) => Number(part));
  return new Date(year, (month || 1) - 1, day || 1);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function renderAircraftSnapshot() {
  if (!hasSelectedAircraftContext()) {
    aircraftSummaryEmptyEl.classList.remove("hidden");
    aircraftSummaryContentEl.classList.add("hidden");
    aircraftProfileErrorEl.textContent = "";
    return;
  }

  aircraftSummaryEmptyEl.classList.add("hidden");
  aircraftSummaryContentEl.classList.remove("hidden");

  const contextFlights = flights.filter((flight) => flight.aircraftId === currentAircraftContext);
  const contextVorChecks = vorChecks.filter((check) => check.aircraftId === currentAircraftContext);
  const profile = aircraftProfiles[currentAircraftContext] || {};

  const currentHobbs = maxNumeric(contextFlights.map((flight) => flight.hobbsEnd));
  const currentTach = maxNumeric(contextFlights.map((flight) => flight.tachEnd));
  const lastVorDate = maxDate(contextVorChecks.map((check) => check.date));

  snapCurrentHobbsEl.textContent = formatOptionalNumber(currentHobbs);
  snapCurrentTachEl.textContent = formatOptionalNumber(currentTach);
  snapLastVorEl.textContent = formatDateOrDash(lastVorDate);
  snapLastAnnualEl.textContent = formatDateOrDash(profile.lastAnnual || null);
  snapEltCheckEl.textContent = formatDateOrDash(profile.eltCheck || null);

  profileLastAnnualInput.value = profile.lastAnnual || "";
  profileEltCheckInput.value = profile.eltCheck || "";
  profileLastTransponderInput.value = profile.lastTransponder || "";
  profileLastPitotStaticInput.value = profile.lastPitotStatic || "";
}

function hasSelectedAircraftContext() {
  return Boolean(currentAircraftContext);
}

function getKnownAircraftIds() {
  return [
    ...new Set(
      [
        ...flights.map((flight) => flight.aircraftId),
        ...vorChecks.map((check) => check.aircraftId),
        ...Object.keys(aircraftProfiles),
      ].filter(Boolean),
    ),
  ].sort();
}

function reconcileAircraftContext() {
  const tails = getKnownAircraftIds();
  let next = currentAircraftContext;
  if (!next && tails.length > 0) {
    next = tails[0];
  } else if (next && !tails.includes(next)) {
    next = tails.length > 0 ? tails[0] : null;
  }

  if (next !== currentAircraftContext) {
    currentAircraftContext = next;
    persistAircraftContext(currentAircraftContext);
  }
}

function showNewAircraftPanel() {
  newAircraftPanel.classList.remove("hidden");
  newAircraftErrorEl.textContent = "";
  if (hasSelectedAircraftContext()) {
    const existing = aircraftProfiles[currentAircraftContext] || {};
    newAircraftManufacturerInput.value = existing.manufacturer || "";
    newAircraftModelInput.value = existing.model || "";
    newAircraftRegistrationInput.value = "";
  } else {
    newAircraftForm.reset();
  }
}

function hideNewAircraftPanel() {
  newAircraftPanel.classList.add("hidden");
  newAircraftErrorEl.textContent = "";
  newAircraftForm.reset();
}

reconcileAircraftContext();
renderApp();
setDefaultDate();
setVorDefaultDate();
setStartingTimesFromHistory();
