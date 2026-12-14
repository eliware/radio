import { expect, test } from "@jest/globals";
import createAirbandConfig from "../../src/airband/config.mjs";
import validateAirbandChannels from "../../src/airband/validate-channels.mjs";

const base = {
  SDR_SERIAL: "851",
  SDR_GAIN: "10",
  UDP_PORT: "15581",
  FREQUENCY_MHZ: "155.1",
  CTCSS_HZ: "77.0",
};

test("validates non-empty channels, unique ports, shared band, and shared tuner gain", () => {
  const sharedDongle = [base, { ...base, UDP_PORT: "15422", FREQUENCY_MHZ: "155.5" }];
  expect(validateAirbandChannels(sharedDongle)).toBe(sharedDongle);
  expect(() => validateAirbandChannels([])).toThrow("At least one channel is required");
  expect(() => validateAirbandChannels([base, base])).toThrow("distinct UDP ports");
  expect(() =>
    validateAirbandChannels([base, { ...base, UDP_PORT: "15422", FREQUENCY_MHZ: "157.6" }]),
  ).toThrow("2.4 MHz band");
  expect(() =>
    validateAirbandChannels([base, { ...base, UDP_PORT: "15422", SDR_GAIN: "15" }]),
  ).toThrow("same SDR_GAIN");
});

test("creates config only after channel validation", () => {
  expect(createAirbandConfig([base])).toMatch(/^fft_size = 256;/);
  expect(() => createAirbandConfig([base, base])).toThrow("distinct UDP ports");
});

test("rejects shared channels outside the configured sample bandwidth", () => {
  const narrowSampleChannels = [
    { ...base, SDR_SAMPLE_RATE: "256000" },
    {
      ...base,
      SDR_SAMPLE_RATE: "256000",
      UDP_PORT: "15422",
      FREQUENCY_MHZ: "157.1",
    },
  ];
  expect(() => createAirbandConfig(narrowSampleChannels)).toThrow("0.248 MHz band");
});

test("rejects non-finite channel frequencies and tuner gains", () => {
  expect(() => validateAirbandChannels([{ ...base, FREQUENCY_MHZ: "NaN" }])).toThrow(
    "finite frequencies",
  );
  expect(() => createAirbandConfig([{ ...base, SDR_GAIN: "Infinity" }])).toThrow(
    "finite SDR_GAIN values",
  );
});

test("rejects SDR serials that could alter the generated config syntax", () => {
  expect(() => createAirbandConfig([{ ...base, SDR_SERIAL: '851"; gain = 0; #' }])).toThrow(
    "SDR_SERIAL is invalid",
  );
});
