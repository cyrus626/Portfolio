import { dateRange } from "./format";

const KIND = { work: "Work", internship: "Internship", volunteer: "Volunteering", freelance: "Freelance" };

// Shared by the Experience and Education sections.
export default function Timeline({ items, primary, secondary, urlKey }) {
  return (
    <ol className="timeline">
      {items.map((i) => (
        <li className="tl-item" key={i.id}>
          <div className="tl-head">
            <h3>{i[primary]}</h3>
            {i.kind && <span className="badge">{KIND[i.kind]}</span>}
          </div>
          <div className="tl-org">
            {i[urlKey] ? (
              <a href={i[urlKey]} target="_blank" rel="noreferrer">
                {i[secondary]}
              </a>
            ) : (
              i[secondary]
            )}
          </div>
          <div className="tl-meta">
            {dateRange(i.start_date, i.end_date, i.is_current)}
            {i.location && ` · ${i.location}`}
          </div>
          {i.description && <p className="tl-desc">{i.description}</p>}
        </li>
      ))}
    </ol>
  );
}
