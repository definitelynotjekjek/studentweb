function norm(s) {
  const t = String(s ?? "").trim();
  return t;
}

export function safeText(s, fallback = "—") {
  const t = norm(s);
  return t ? t : fallback;
}

export function compareText(a, b) {
  return norm(a).localeCompare(norm(b), undefined, { sensitivity: "base" });
}

