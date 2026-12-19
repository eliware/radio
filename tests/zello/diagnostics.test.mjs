import { expect, jest, test } from "@jest/globals";
import createResponseDiagnostics from "../../src/zello/diagnostics.mjs";

test("logs sanitized command errors once per minute", () => {
  const log = { warn: jest.fn() };
  let now = 60000;
  const diagnostics = createResponseDiagnostics({
    diagnoseResponseValues: true,
    log,
    now: () => now,
  });
  const pending = { command: "stop_stream", channel: "PD" };
  diagnostics.commandError({ error: "invalid stream id", password: "private" }, pending);
  diagnostics.commandError({ error: "invalid stream id" }, pending);
  expect(log.warn).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(log.warn.mock.calls[0][1])).not.toContain("private");
  now += 60000;
  diagnostics.commandError({ error: "denied" }, pending);
  expect(log.warn).toHaveBeenCalledTimes(2);
  diagnostics.commandError({ error: "denied" }, {});
  expect(log.warn).toHaveBeenCalledTimes(3);
});
