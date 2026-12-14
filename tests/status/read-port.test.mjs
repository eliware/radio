import { expect, test } from "@jest/globals";
import readStatusPort from "../../src/status/read-port.mjs";

test("accepts a valid status port", () => {
  expect(readStatusPort("3080")).toBe(3080);
});

test("defaults the status port to the repository ID", () => {
  expect(readStatusPort(undefined)).toBe(3080);
});
