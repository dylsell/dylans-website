import { holes, tees } from "./terrain";
import css from "./golf.module.css";

// Original playing notes for the simulated layout. See docs/baker-routing.md.
const notes = [
  "Take an extra look at the climb. The bunker to the right makes the middle of this green a good first target.",
  "The second shot runs downhill. Check the rollout in Scout before you decide to go for it in two.",
  "Favor the right half of the green. A shot that comes up short on the left leaves you digging out of sand.",
  "You’ll feel the climb on the second shot. Leave yourself a full wedge for the last stretch.",
  "Check the carry over the front bunker. There’s very little green to work with once you clear it.",
  "Two marshes. Find the strip of fairway between them or take enough club to clear both.",
  "Let your drive run into the valley. Save a little extra club for the uphill shot back out.",
  "There’s room on the left off the tee. The tradeoff is a tougher angle over the greenside sand.",
  "Work the tee shot left around the corner. Find the middle of the green to finish the front nine.",
  "Take the extra roll off the tee. The green angles away to the right, so check the wind on the long approach.",
  "The longest hole on the card. Pick your third shot first, then work back to a landing spot for your second.",
  "The drive drops off a ridge. Check where it’ll stop before you pick a club for the climb to the green.",
  "A miss to the right leaves a manageable chip. Take that option if the wind makes it tough to hold the green.",
  "Check your carry across the wetland. Once you’ve got that covered, pay attention to which way the putt will break.",
  "The pond brings a decision into play. Follow the bend for a wedge in, or take the direct line and chase an eagle.",
  "If you’re tempted to drive it, look at the rollout first. A short wedge can give you a better putt.",
  "There’s a bunker across the front beyond the marsh. Aim into the long part of the green, toward the back left.",
  "Sand squeezes the landing area from both sides. Find the fairway and take enough club to finish the climb.",
];

export function HoleBook({
  index,
  teeBox,
  next = false,
}: {
  index: number;
  teeBox: number;
  next?: boolean;
}) {
  return (
    <div className={next ? css.nextBook : css.book}>
      <div
        role="img"
        aria-label={"Aerial view of Baker Hill hole " + (index + 1)}
        style={{ backgroundImage: "url(/personal/kids/golf/photo/" + (index + 1) + ")" }}
      />
      <div>
        <small>
          {next ? "Next · No. " + (index + 1) + " · " : ""}Par {holes[index].par} ·{" "}
          {tees[teeBox].yards[index]} yd
        </small>
        <p>{notes[index]}</p>
      </div>
    </div>
  );
}
