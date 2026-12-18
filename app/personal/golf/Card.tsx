import { holes, tees } from "./terrain";
import { relative, result } from "./round";
import styles from "./Card.module.css";

type CardProps = {
  teeBox: number;
  first: number;
  last: number;
  scores: number[];
  index: number;
};

function mark(diff: number) {
  if (diff <= -2) return styles.eagle;
  if (diff < 0) return styles.birdie;
  if (diff >= 2) return styles.double;
  if (diff > 0) return styles.bogey;
}

export function Card({ teeBox, first, last, scores, index }: CardProps) {
  const tee = tees[teeBox];
  const practice = first === last;
  const entries = holes.map(({ par, number }, i) => ({
    number,
    par,
    yards: tee.yards[i],
    included: first <= i && i <= last,
    score: scores[i] || 0,
    current: index === i && (!scores[i] || practice),
  }));

  function totals(rows: typeof entries) {
    const round = rows.filter((r) => r.included);
    const played = round.filter((r) => r.score);
    return {
      yards: round.reduce((n, r) => n + r.yards, 0),
      par: round.reduce((n, r) => n + r.par, 0),
      score: played.reduce((n, r) => n + r.score, 0),
      diff: played.reduce((n, r) => n + r.score - r.par, 0),
      count: played.length,
    };
  }

  const total = totals(entries);
  const complete = total.count === last - first + 1;

  return (
    <div className={styles.card}>
      {[0, 9].map((start) => {
        if (first > start + 8 || last < start) return null;
        const nine = entries.slice(start, start + 9);
        const side = totals(nine);
        return (
          <table key={start} aria-label={start ? "Back nine" : "Front nine"}>
            <colgroup>
              <col className={styles.label} />
              {nine.map((r) => (
                <col key={r.number} className={r.current ? styles.current : undefined} />
              ))}
              <col className={styles.side} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Hole</th>
                {nine.map((r) => (
                  <th
                    key={r.number}
                    scope="col"
                    aria-current={r.current ? "step" : undefined}
                    data-muted={!r.included}
                  >
                    {r.number}
                  </th>
                ))}
                <th scope="col">{practice ? "Sum" : start ? "In" : "Out"}</th>
              </tr>
            </thead>
            <tbody>
              <tr className={styles.yards}>
                <th scope="row">Yards</th>
                {nine.map((r) => (
                  <td key={r.number} data-muted={!r.included}>
                    {r.yards}
                  </td>
                ))}
                <td>{side.yards}</td>
              </tr>
              <tr>
                <th scope="row">Par</th>
                {nine.map((r) => (
                  <td key={r.number} data-muted={!r.included}>
                    {r.par}
                  </td>
                ))}
                <td>{side.par}</td>
              </tr>
              <tr className={styles.scores}>
                <th scope="row">Score</th>
                {nine.map(({ number, score, par, included }) => (
                  <td
                    key={number}
                    aria-label={included && score ? `${score}, ${result(score, par)}` : undefined}
                  >
                    {included &&
                      (score ? (
                        <span className={mark(score - par)}>{score}</span>
                      ) : (
                        <span className={styles.empty}>–</span>
                      ))}
                  </td>
                ))}
                <td>{side.score || "–"}</td>
              </tr>
            </tbody>
          </table>
        );
      })}
      <div className={styles.total}>
        <strong>Total</strong>
        <span>{total.yards.toLocaleString("en-US")} yd</span>
        <span>Par {total.par}</span>
        <span className={styles.strokes}>
          <strong>{total.score || "–"}</strong>{" "}
          {complete || !total.count ? (total.score === 1 ? "stroke" : "strokes") : `thru ${total.count}`}
        </span>
        <strong className={styles.diff}>{total.count ? relative(total.diff) : "–"}</strong>
      </div>
      <div className={styles.legend}>
        <span>
          <i className={styles.eagle} />
          Eagle or better
        </span>
        <span>
          <i className={styles.birdie} />
          Birdie
        </span>
        <span>
          <i className={styles.bogey} />
          Bogey
        </span>
        <span>
          <i className={styles.double} />
          Double+
        </span>
      </div>
    </div>
  );
}
