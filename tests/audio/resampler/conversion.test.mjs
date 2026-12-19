import { expect, test } from "@jest/globals";
import convertResamplerInput from "../../../src/audio/resampler/conversion.mjs";
test("converts float samples to signed PCM", () => {
  const input = Buffer.alloc(4);
  input.writeFloatLE(1);
  expect(convertResamplerInput(input).readInt16LE()).toBe(32767);
});
