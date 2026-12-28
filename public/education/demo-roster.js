// Anonymous student placeholders for the public OKPT project demo.
// Real student names and individual social categories are available only in the authenticated staff workspace.
function hashCode(value) {
  let hash = 2166136261;
  for (const char of String(value || "")) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function demoRosterForGroup(group) {
  const code = String(group?.code || "DEMO");
  const countRaw = Number(group?.roster_total || group?.summary_total || 25);
  const count = Number.isFinite(countRaw) ? Math.max(1, Math.min(60, Math.round(countRaw))) : 25;
  const slug = code.toLowerCase().replace(/[^a-zа-я0-9]+/giu, "-").replace(/^-|-$/g, "");
  const seed = hashCode(code);
  return Array.from({ length: count }, (_, index) => ({
    id: "demo-" + slug + "-" + String(index + 1).padStart(3, "0") + "-" + seed.toString(36),
    full_name: "Обучающийся №" + String(index + 1).padStart(2, "0"),
    age_label: "Не раскрывается в открытой версии",
    record_label: "Обезличенная демонстрационная запись"
  }));
}

export function demoSocialSamplesForGroup() {
  // Individual social-category names are intentionally not simulated in the public demo.
  return [];
}
