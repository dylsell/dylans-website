import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Box3, Mesh, Raycaster, Vector3 } from "three";
import { createGolfer } from "./golfer";
import { playerIds, players } from "./players";
import { ballRadius, clubs } from "./shots";

test("the lineup and standing models use the requested heights in the same world units", () => {
  const heights = { dylan: 70, jack: 79, romie: 70 };
  assert.deepEqual(playerIds, Object.keys(heights));
  for (const id of playerIds) {
    const golfer = createGolfer(id);
    golfer.posePortrait(0);
    const top = new Box3().setFromObject(golfer.root, true).max.y;
    assert.equal(players[id].inches, heights[id]);
    assert.ok(Math.abs(top * 36 - heights[id]) < 0.15, id);
  }
});

test("each golfer's clubface meets the ball at impact for full and partial swings", () => {
  const ray = new Raycaster(new Vector3(0, ballRadius, 0), new Vector3(0, 0, 1));
  for (const id of playerIds) {
    const golfer = createGolfer(id);
    for (const { name } of clubs) {
      for (const power of [0.3, 1]) {
        golfer.pose(0.55, power, name === "Putter", name, 0);
        golfer.root.updateMatrixWorld(true);
        const visible: Mesh[] = [];
        golfer.root.traverseVisible((o) => {
          if (o instanceof Mesh) visible.push(o);
        });
        const hit = ray.intersectObjects(visible, false)[0];
        assert.ok(hit && Math.abs(hit.distance - ballRadius) < 0.0001, id + " with " + name);
      }
    }
  }
});
