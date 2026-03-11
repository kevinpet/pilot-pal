import {
  normalizeDateValue,
  normalizeTextValue,
  readOptionalNumber,
  roundOptionalTenth,
  roundTenth,
  isHeading,
} from "./utils.mjs";

export const FLIGHT_STORAGE_KEY = "ga-flight-log-v1";
export const VOR_STORAGE_KEY = "ga-vor-checks-v1";
export const AIRCRAFT_CONTEXT_STORAGE_KEY = "ga-aircraft-context-v1";
export const AIRCRAFT_PROFILE_STORAGE_KEY = "ga-aircraft-profiles-v1";

function normalizeAircraftId(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const normalized = String(value).trim().toUpperCase();
  if (!normalized || normalized === "NONE" || normalized === "NULL" || normalized === "UNDEFINED") {
    return null;
  }
  return normalized;
}

function readOptionalDurationHours(value) {
  const numeric = readOptionalNumber(value);
  if (numeric !== null) {
    return numeric;
  }
  const text = String(value || "").trim();
  if (!text) {
    return null;
  }
  const match = text.match(/^(\d{1,2}):([0-5]\d)$/);
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours + minutes / 60;
}

export function normalizeFlight(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const hobbsStart = readOptionalNumber(raw.hobbsStart);
  const hobbsEnd = readOptionalNumber(raw.hobbsEnd);
  const tachStart = readOptionalNumber(raw.tachStart);
  const tachEnd = readOptionalNumber(raw.tachEnd);
  const fuelAdded = readOptionalNumber(raw.fuelAdded);
  const oilAdded = readOptionalNumber(raw.oilAdded);
  const hobbsDurationRaw = readOptionalNumber(raw.hobbsDuration);
  const tachDurationRaw = readOptionalNumber(raw.tachDuration);
  const legacyDuration = readOptionalNumber(raw.duration);
  const totalTimeRaw = readOptionalDurationHours(raw.totalTime ?? raw.total_time ?? raw.total);

  const aircraftId = normalizeAircraftId(raw.aircraftId);
  if (!raw.date || !aircraftId) {
    return null;
  }
  if ((hobbsStart === null) !== (hobbsEnd === null)) {
    return null;
  }
  if ((tachStart === null) !== (tachEnd === null)) {
    return null;
  }
  if (hobbsStart !== null && hobbsEnd !== null && hobbsEnd < hobbsStart) {
    return null;
  }
  if (tachStart !== null && tachEnd !== null && tachEnd < tachStart) {
    return null;
  }
  if ((fuelAdded !== null && fuelAdded < 0) || (oilAdded !== null && oilAdded < 0)) {
    return null;
  }

  const resolvedHobbsDuration = hobbsStart !== null && hobbsEnd !== null
    ? roundTenth(hobbsEnd - hobbsStart)
    : (hobbsDurationRaw ?? legacyDuration);
  const resolvedTachDuration = tachStart !== null && tachEnd !== null
    ? roundTenth(tachEnd - tachStart)
    : tachDurationRaw;
  const resolvedTotalTime = totalTimeRaw ?? resolvedHobbsDuration ?? resolvedTachDuration ?? legacyDuration;

  if (resolvedHobbsDuration !== null && resolvedHobbsDuration < 0) {
    return null;
  }
  if (resolvedTachDuration !== null && resolvedTachDuration < 0) {
    return null;
  }
  if (resolvedTotalTime !== null && resolvedTotalTime < 0) {
    return null;
  }

  return {
    id: raw.id || crypto.randomUUID(),
    date: raw.date,
    aircraftId,
    departure: String(raw.departure || "").toUpperCase(),
    arrival: String(raw.arrival || "").toUpperCase(),
    hobbsStart: roundOptionalTenth(hobbsStart),
    hobbsEnd: roundOptionalTenth(hobbsEnd),
    hobbsDuration: roundOptionalTenth(resolvedHobbsDuration),
    totalTime: roundOptionalTenth(resolvedTotalTime),
    tachStart: roundOptionalTenth(tachStart),
    tachEnd: roundOptionalTenth(tachEnd),
    tachDuration: roundOptionalTenth(resolvedTachDuration),
    fuelAdded: roundOptionalTenth(fuelAdded),
    oilAdded: roundOptionalTenth(oilAdded),
    notes: String(raw.notes || ""),
  };
}

export function normalizeVorCheck(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obs = readOptionalNumber(raw.obs);
  const indication = readOptionalNumber(raw.indication);
  const error = readOptionalNumber(raw.error);

  const aircraftId = normalizeAircraftId(raw.aircraftId);
  if (!raw.date || !aircraftId) {
    return null;
  }
  if ((obs !== null && !isHeading(obs)) || (indication !== null && !isHeading(indication))) {
    return null;
  }
  if (error !== null && error < 0) {
    return null;
  }

  return {
    id: raw.id || crypto.randomUUID(),
    date: String(raw.date),
    aircraftId,
    method: String(raw.method || "Other"),
    reference: String(raw.reference || ""),
    obs: roundOptionalTenth(obs),
    indication: roundOptionalTenth(indication),
    error: roundOptionalTenth(error),
    notes: String(raw.notes || ""),
  };
}

export function loadFlights() {
  try {
    const raw = localStorage.getItem(FLIGHT_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(normalizeFlight).filter(Boolean);
  } catch {
    return [];
  }
}

export function loadVorChecks() {
  try {
    const raw = localStorage.getItem(VOR_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(normalizeVorCheck).filter(Boolean);
  } catch {
    return [];
  }
}

export function loadAircraftContext() {
  try {
    const value = localStorage.getItem(AIRCRAFT_CONTEXT_STORAGE_KEY);
    if (!value || value === "__ALL__") {
      return null;
    }
    return normalizeAircraftId(value);
  } catch {
    return null;
  }
}

export function loadAircraftProfiles() {
  try {
    const raw = localStorage.getItem(AIRCRAFT_PROFILE_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const normalized = {};
    for (const [aircraftId, profile] of Object.entries(parsed)) {
      if (!profile || typeof profile !== "object") {
        continue;
      }
      const normalizedAircraftId = normalizeAircraftId(aircraftId);
      if (!normalizedAircraftId) {
        continue;
      }
      normalized[normalizedAircraftId] = {
        lastAnnual: normalizeDateValue(profile.lastAnnual),
        eltCheck: normalizeDateValue(profile.eltCheck),
        lastTransponder: normalizeDateValue(profile.lastTransponder),
        lastPitotStatic: normalizeDateValue(profile.lastPitotStatic),
        manufacturer: normalizeTextValue(profile.manufacturer),
        model: normalizeTextValue(profile.model),
        registration: normalizeTextValue(profile.registration) || normalizedAircraftId,
      };
    }
    return normalized;
  } catch {
    return {};
  }
}

export function persistFlights(flights) {
  localStorage.setItem(FLIGHT_STORAGE_KEY, JSON.stringify(flights));
}

export function persistVorChecks(vorChecks) {
  localStorage.setItem(VOR_STORAGE_KEY, JSON.stringify(vorChecks));
}

export function persistAircraftContext(currentAircraftContext) {
  if (!normalizeAircraftId(currentAircraftContext)) {
    localStorage.removeItem(AIRCRAFT_CONTEXT_STORAGE_KEY);
    return;
  }
  localStorage.setItem(AIRCRAFT_CONTEXT_STORAGE_KEY, normalizeAircraftId(currentAircraftContext));
}

export function persistAircraftProfiles(aircraftProfiles) {
  localStorage.setItem(AIRCRAFT_PROFILE_STORAGE_KEY, JSON.stringify(aircraftProfiles));
}

export function clearAllData() {
  localStorage.removeItem(FLIGHT_STORAGE_KEY);
  localStorage.removeItem(VOR_STORAGE_KEY);
  localStorage.removeItem(AIRCRAFT_CONTEXT_STORAGE_KEY);
  localStorage.removeItem(AIRCRAFT_PROFILE_STORAGE_KEY);
}
