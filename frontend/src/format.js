// "2024-03" -> "Mar 2024"
const fmt = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
};

export function dateRange(start, end, current) {
  const to = current ? "Present" : end ? fmt(end) : "";
  return to ? `${fmt(start)} – ${to}` : fmt(start);
}
