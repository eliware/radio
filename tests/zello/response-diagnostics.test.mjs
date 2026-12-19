import { expect, jest, test } from "@jest/globals";
import createInvalidResponseTracker from "../../src/zello/response-diagnostics.mjs";
test("reports repeated invalid responses", () => {
  const onRepeatedInvalid = jest.fn();
  const tracker = createInvalidResponseTracker({ onRepeatedInvalid });
  for (let seq = 1; seq <= 3; seq++) tracker.record({ seq }, {}, seq);
  expect(onRepeatedInvalid).toHaveBeenCalledTimes(1);
  tracker.reset();
});
