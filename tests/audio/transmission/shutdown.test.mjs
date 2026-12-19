import { expect, jest, test } from "@jest/globals";
import closeTransmission from "../../../src/audio/transmission/shutdown.mjs";

test("closes the sender after shutdown", async () => {
  const sender = { close: jest.fn() };
  const end = jest.fn();
  const close = closeTransmission({
    isClosed: () => false,
    markClosed: jest.fn(),
    idle: { reset: jest.fn() },
    start: { close: jest.fn(), isStarting: false },
    recovery: { cancelAbandonedStop: jest.fn(), stopAbandoned: async () => {} },
    end,
    sender,
  });
  await close();
  expect(end).toHaveBeenCalledWith(true);
  expect(sender.close).toHaveBeenCalledTimes(1);
});
