import { expect, jest, test } from "@jest/globals";
import createBroadcastifyOutput from "../../src/broadcastify/output.mjs";

test("closes both resources when one fails", async () => {
  const stream = {
    write: jest.fn(),
    close: async () => {
      throw new Error("failed");
    },
  };
  const supervisor = { ready: () => true, status: () => ({}), close: jest.fn() };
  const output = createBroadcastifyOutput("channel", stream, supervisor);
  await expect(output.close()).rejects.toThrow("failed");
  expect(supervisor.close).toHaveBeenCalledTimes(1);
});
