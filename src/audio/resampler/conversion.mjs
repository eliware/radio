import convertFloatPcmToS16le from "../pcm-conversion.mjs";
export default function convertResamplerInput(pcm) {
  return convertFloatPcmToS16le(pcm);
}
