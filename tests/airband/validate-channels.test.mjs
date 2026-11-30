import { expect, test } from "@jest/globals";
import validateAirbandChannels from "../../src/airband/validate-channels.mjs";

test("accepts a valid channel configuration", () => {
  const channels = [
    {
      SDR_SERIAL: "851",
      SDR_GAIN: "10",
      UDP_PORT: "15581",
      FREQUENCY_MHZ: "155.1",
    },
  ];
  expect(validateAirbandChannels(channels)).toBe(channels);
});

test("requires channels on one dongle to use the same sample rate", () => {
  const channels = [
    {
      SDR_SERIAL: "851",
      SDR_SAMPLE_RATE: "256000",
      UDP_PORT: "15581",
      FREQUENCY_MHZ: "155.1",
    },
    {
      SDR_SERIAL: "851",
      SDR_SAMPLE_RATE: "2560000",
      UDP_PORT: "15582",
      FREQUENCY_MHZ: "155.5",
    },
  ];
  expect(() => validateAirbandChannels(channels)).toThrow(
    "Channels on SDR 851 must use the same SDR_SAMPLE_RATE",
  );
});
