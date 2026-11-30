const ranges = { FREQUENCY_MHZ: [24, 1766], CTCSS_HZ: [67, 254.1] };

function required(values, name) {
  const value = values[name]?.trim();
  if (!value) throw new Error(`${name} must be set`);
  return value;
}

export default function validateSdrSettings(values) {
  required(values, "SDR_SERIAL");
  required(values, "UDP_PORT");
  if (!/^[a-zA-Z0-9_-]+$/.test(values.SDR_SERIAL)) throw new Error("SDR_SERIAL is invalid");
  for (const [name, [min, max]] of Object.entries(ranges)) {
    const value = Number(required(values, name));
    if (!Number.isFinite(value) || value < min || value > max)
      throw new Error(`${name} is invalid`);
  }
  const udpPort = Number(required(values, "UDP_PORT"));
  if (!Number.isInteger(udpPort) || udpPort < 1024 || udpPort > 65535)
    throw new Error("UDP_PORT must be an integer from 1024 to 65535");
  values.UDP_PORT = String(udpPort);
  const gain = Number(values.SDR_GAIN ?? 10);
  if (!Number.isFinite(gain) || gain < 0 || gain > 49.6)
    throw new Error("SDR_GAIN must be a number from 0 to 49.6 dB");
  values.SDR_GAIN = String(gain);
  const sampleRate = Number(values.SDR_SAMPLE_RATE ?? 2560000);
  if (!Number.isInteger(sampleRate) || sampleRate < 225001 || sampleRate > 3200000)
    throw new Error("SDR_SAMPLE_RATE must be an integer from 225001 to 3200000 Hz");
  if (sampleRate > 300000 && sampleRate < 900001)
    throw new Error("SDR_SAMPLE_RATE must be 225001 to 300000 or 900001 to 3200000 Hz");
  values.SDR_SAMPLE_RATE = String(sampleRate);
}
