import { useState } from "react";
import { Field } from "./Ink";

type Buyer = [size: number, name: string, request: string, options?: number[]];
type Booking = { group: number; seats: number[] };
const boards: { buyers: Buyer[]; hint: string }[] = [
  {
    buyers: [
      [1, "One regular", "Wants seat 4 or 5.", [4, 5]],
      [2, "Two friends", "Together, with one on the aisle.", [1, 6]],
      [3, "A family of three", "Three seats together."],
    ],
    hint: "Try sitting the family on the left. Which three seats does that leave?",
  },
  {
    buyers: [
      [2, "Two relatives", "Together, with one in seat 3.", [3]],
      [1, "One late arrival", "Needs an aisle.", [1, 6]],
      [3, "Three friends", "Together, with one in seat 5.", [5]],
    ],
    hint: "Start with the friends at the right end of the row.",
  },
  {
    buyers: [
      [2, "Two neighbors", "Together, with one in seat 2.", [2]],
      [2, "Two cousins", "Together, with one in seat 3.", [3]],
      [2, "Two regulars", "Together, with one on an aisle.", [1, 6]],
    ],
    hint: "Start at the right aisle with the regulars.",
  },
];
const colors = ["#005139", "#a04730", "#50597c"];

export function SixSeats() {
  const [board, setBoard] = useState(0);
  const [history, setHistory] = useState<Booking[]>([]);
  const [current, choose] = useState(0);
  const [message, setMessage] = useState("");
  const { buyers, hint } = boards[board];
  const complete = history.length === buyers.length;
  const occupied = (seat: number) =>
    history.find((b) => b.seats.includes(seat));
  function place(first: number) {
    if (complete) return;
    const [size, , request, options] = buyers[current];
    const seats = Array.from({ length: size }, (_, j) => first + j);
    if (seats.some((s) => s > 6 || occupied(s)))
      return setMessage(
        "They won’t fit there. Pick another starting seat or undo the last move.",
      );
    if (options && !options.some((n) => seats.includes(n)))
      return setMessage("Try another spot. " + request);
    const booked = [...history, { group: current, seats }];
    setHistory(booked);
    choose(buyers.findIndex((_, k) => !booked.some((b) => b.group === k)));
    setMessage("");
  }
  function reset() {
    setHistory([]);
    choose(0);
    setMessage("");
  }
  const prompt = complete
    ? board === 0
      ? "Sold out. The guy who sold me my first tickets? I met him at a Harley-Davidson dealership."
      : "Sold out. All six fans got the seats they wanted."
    : buyers[current][0] === 1
      ? "Choose a seat for " +
        (board === 0 ? "the regular." : "the late arrival.")
      : "Pick the first of " +
        buyers[current][0] +
        " seats, counting left to right.";
  return (
    <section id="six">
      <h2>Six seats</h2>
      <p className="prelude">
        When I was 11, I bought Yankees and Mets tickets from a season ticket
        holder and sold them on eBay. Try seating these three fictional groups
        in one row.
      </p>
      <div className="playspace">
        <Field />
        <div className="seats" role="group" aria-label="Seat numbers">
          {[1, 2, 3, 4, 5, 6].map((n) => {
            const taken = occupied(n);
            return (
              <button
                key={n}
                className="seat"
                aria-label={
                  "Seat " +
                  n +
                  (taken ? " taken by " + buyers[taken.group][1] : " available")
                }
                disabled={!!taken}
                data-occupied={!!taken}
                style={{ color: taken ? colors[taken.group] : undefined }}
                onClick={() => place(n)}
              >
                <svg viewBox="0 0 60 60" aria-hidden="true">
                  <rect
                    className="chair"
                    x="6"
                    y="4"
                    width="48"
                    height="47"
                    rx="9"
                    fill="#faf9f5"
                    stroke="#265c49"
                    strokeWidth="1.5"
                  />
                  <path
                    className="rest"
                    d="M3 22h5v19q21 6 44 0V22h5v24q0 7-7 7H10q-7 0-7-7Z"
                  />
                  <text x="30" y="31" textAnchor="middle" fontSize="19">
                    {n}
                  </text>
                </svg>
              </button>
            );
          })}
        </div>
        <div className="aisles">
          <span>← Aisle</span>
          <span>Aisle →</span>
        </div>
      </div>
      <div role="group" aria-label="Choose which group to seat">
        {buyers.map(([num, name, want], i) => {
          const placed = history.find((b) => b.group === i);
          return (
            <button
              key={name}
              disabled={!!placed}
              data-placed={!!placed}
              className="buy"
              aria-pressed={current === i}
              onClick={() => {
                choose(i);
                setMessage("");
              }}
            >
              <span className="count" style={{ backgroundColor: colors[i] }}>
                {num}
              </span>
              <span>
                {name}
                <small>{want}</small>
              </span>
              <span className="state">
                {placed
                  ? placed.seats.join(" · ")
                  : current === i
                    ? "Placing"
                    : "Select"}
              </span>
            </button>
          );
        })}
      </div>
      <div id="seatStatus" role="status">
        {message || prompt}
      </div>
      <div className="underbar">
        <button className="txt" onClick={reset}>
          Start over
        </button>
        <button
          className="txt"
          disabled={!history.length}
          onClick={() => {
            choose(history[history.length - 1].group);
            setHistory(history.slice(0, -1));
            setMessage("");
          }}
        >
          Undo
        </button>
        {complete ? (
          <button
            className="solid"
            onClick={() => {
              setBoard((board + 1) % boards.length);
              reset();
            }}
          >
            {board === boards.length - 1 ? "Play again" : "Next puzzle →"}
          </button>
        ) : (
          <button className="txt" onClick={() => setMessage(hint)}>
            Hint
          </button>
        )}
      </div>
    </section>
  );
}
