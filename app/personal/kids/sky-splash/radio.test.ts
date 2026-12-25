import assert from "node:assert/strict";
import test from "node:test";
import { commandStream } from "./radio";

test("partial speech controls the jet once and Go waits for the complete phrase", () => {
  const actions: string[] = [];
  const decode = commandStream(
    (command) => actions.push(command),
    () => actions.push("retry"),
  );
  decode("go", false);
  decode("go faster", false);
  decode("go faster", true);
  decode("up", false);
  decode("up up", true);
  decode("spray", false);
  decode("spray water", true);
  decode("[unk]", true);
  decode("go", true);
  assert.deepEqual(actions, ["Faster", "Up", "Up", "Spray", "retry", "Go"]);
});
