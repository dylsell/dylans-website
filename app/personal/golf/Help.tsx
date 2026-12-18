import { Icon } from "./Icon";
import css from "./golf.module.css";

export function Help({ close }: { close: () => void }) {
  return (
    <section className={css.panel} role="dialog" aria-label="How to play" aria-modal="true">
      <button aria-label="Close guide" className={css.x} onClick={close}>
        <Icon name="close" />
      </button>
      <small>Field guide</small>
      <h2>Playing Baker Hill</h2>
      <ol className={css.guide}>
        <li>
          <b>Pick the shot.</b> Your caddie suggests a club, line and power. Drag the view to aim. Tap the
          map or tap in Scout to choose a landing spot. In three-click play, allow for wind yourself.
          Assisted play adjusts your starting line for wind.
        </li>
        <li>
          <b>Time the swing.</b> Tap Swing, tap again at the gold power mark, then tap at the white strike
          line on the way back. A full swing turns around automatically. Switch to Assisted in the menu for
          one-tap shots.
        </li>
        <li>
          <b>Read the green.</b> Each square is a yard. The beads flow downhill. The dots trace the start of
          your putt. Adjust the line and pace for the break.
        </li>
        <li>
          <b>Keep score.</b> Water and out of bounds cost a stroke and a retry from the same spot. Rounds
          save on this device. Practice leaves your round intact.
        </li>
      </ol>
      <p className={css.foot}>
        Space to swing or skip flight · ← → aim · ↑ ↓ power · A / D clubs · V scout · Esc menu
        <br />
        Controller during play · Left stick to aim and change power · X to swing · L1 / R1 clubs · △ scout ·
        □ caddie · ○ cancel · Options menu
      </p>
      <p className={css.foot}>
        A personal simulation using{" "}
        <a href="https://www.bakerhill.org/golf/scorecard2" target="_blank" rel="noreferrer">
          Baker Hill’s scorecard
        </a>{" "}
        and{" "}
        <a
          href="https://www.bakerhill.org/club/scripts/custom/custom.asp?CID=986&NS=GOLF&PAGECFG=COURSETOURV2"
          target="_blank"
          rel="noreferrer"
        >
          tour photos
        </a>
        . Routing ©{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap contributors
        </a>
        . Elevation from USGS 3DEP. Tee placement, contours, trees and weather are approximate.
      </p>
    </section>
  );
}
