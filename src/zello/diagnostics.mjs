import sanitizeMetadata from "../logging/metadata.mjs";
import { privateKeys } from "../logging/log-record.mjs";
import { knownSecrets } from "../logging/secrets.mjs";

export default function createResponseDiagnostics({ diagnoseResponseValues, log, now }) {
  const lastCommandErrorLogAt = new Map();
  return {
    commandError(response, pending) {
      if (!diagnoseResponseValues || typeof response.error !== "string") return;
      const command = pending.command ?? "unknown";
      const channel = pending.channel;
      const key = `${command}:${channel ?? ""}`;
      const currentTime = now();
      if (currentTime - (lastCommandErrorLogAt.get(key) ?? 0) >= 60000) {
        lastCommandErrorLogAt.set(key, currentTime);
        log.warn("Zello command returned an error", {
          command,
          ...(channel && { channel }),
          response: sanitizeMetadata(response, knownSecrets, privateKeys),
        });
      }
    },
  };
}
