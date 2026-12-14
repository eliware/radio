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

test("limits shared channel span to the configured sample bandwidth", () => {
  const channels = [
    {
      SDR_SERIAL: "851",
      SDR_SAMPLE_RATE: "256000",
      UDP_PORT: "15581",
      FREQUENCY_MHZ: "155.1",
    },
    {
      SDR_SERIAL: "851",
      SDR_SAMPLE_RATE: "256000",
      UDP_PORT: "15582",
      FREQUENCY_MHZ: "155.5",
    },
  ];
  expect(() => validateAirbandChannels(channels)).toThrow("0.248 MHz band");
});

test("rejects non-finite sample rates and accepts default sample rate and gain", () => {
  const channel = {
    SDR_SERIAL: "851",
    UDP_PORT: "15581",
    FREQUENCY_MHZ: "155.1",
  };
  expect(validateAirbandChannels([channel])).toBeTruthy();
  expect(() => validateAirbandChannels([{ ...channel, SDR_SAMPLE_RATE: "NaN" }])).toThrow(
    "finite SDR_SAMPLE_RATE values",
  );
});
