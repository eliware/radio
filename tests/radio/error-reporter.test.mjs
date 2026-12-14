import { expect, jest, test } from "@jest/globals";
import createComponentErrorReporter from "../../src/radio/error-reporter.mjs";

test("suppresses repeated errors and reports a summary after the time window", () => {
  jest.useFakeTimers();
  const onError = jest.fn();
  const reportError = createComponentErrorReporter({ onError });
  const error = new Error("Invalid Zello response");
  reportError(error);
  reportError(error);
  expect(onError).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(60000);
  reportError(error);
  expect(onError).toHaveBeenLastCalledWith(
    expect.objectContaining({
      message: "Repeated error suppressed 1 times: Invalid Zello response",
    }),
  );
  jest.useRealTimers();
});

test("reports string errors and keeps the recent error map bounded", () => {
  const onError = jest.fn();
  const reportError = createComponentErrorReporter({ onError });
  reportError("plain error");
  for (let index = 0; index < 101; index += 1) reportError(new Error(`unique error ${index}`));
  expect(onError).toHaveBeenCalledTimes(102);
  expect(onError).toHaveBeenCalledWith("plain error");
});
