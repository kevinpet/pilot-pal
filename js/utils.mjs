export function roundTenth(value) {
  return Math.round(value * 10) / 10;
}

export function roundOptionalTenth(value) {
  return value === null ? null : roundTenth(value);
}

export function readOptionalNumber(value) {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatOptionalNumber(value) {
  return value === null ? "-" : value.toFixed(1);
}

export function formatOptionalQuantity(value, unit) {
  return value === null ? "-" : `${value.toFixed(1)} ${unit}`;
}

export function formatRange(start, end) {
  if (start === null || end === null) {
    return "-";
  }
  return `${start.toFixed(1)} - ${end.toFixed(1)}`;
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function isHeading(value) {
  return value >= 0 && value <= 359;
}

export function angularDifference(a, b) {
  const delta = Math.abs(a - b) % 360;
  return delta > 180 ? 360 - delta : delta;
}

export function maxNumeric(values) {
  const nums = values.filter((value) => value !== null && Number.isFinite(value));
  if (nums.length === 0) {
    return null;
  }
  return Math.max(...nums);
}

export function maxDate(values) {
  const dates = values.filter((value) => Boolean(value));
  if (dates.length === 0) {
    return null;
  }
  return dates.reduce((latest, candidate) => (candidate > latest ? candidate : latest));
}

export function normalizeDateValue(value) {
  if (!value) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed ? trimmed : null;
}

export function formatDateOrDash(value) {
  return value ? value : "-";
}

export function normalizeTextValue(value) {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed ? trimmed : null;
}
