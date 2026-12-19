import { expect, jest, test } from "@jest/globals";
import closeChannelSessions from "../../src/radio/sessions.mjs";
test("closes every channel session", async () => {
  const close = jest.fn();
  await closeChannelSessions([{ session: { close } }, { session: { close } }]);
  expect(close).toHaveBeenCalledTimes(2);
});
