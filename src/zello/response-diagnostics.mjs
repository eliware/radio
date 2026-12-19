import sanitizeMetadata from "../logging/metadata.mjs";
import { privateKeys } from "../logging/log-record.mjs";
import { knownSecrets } from "../logging/secrets.mjs";

export default function createInvalidResponseTracker({
  diagnoseResponseValues,
  onRepeatedInvalid,
}) {
  let count = 0;
  let since = 0;
  let responses = [];
  return {
    reset() {
      count = 0;
      responses = [];
    },
    record(response, pending, sequence) {
      const now = Date.now();
      if (count === 0 || now - since > 10000) {
        count = 0;
        since = now;
        responses = [];
      }
      count += 1;
      responses.push({
        command: pending.command ?? "unknown",
        sequence,
        fields: Object.fromEntries(
          Object.entries(response).map(([key, value]) => [
            key,
            value === null ? "null" : Array.isArray(value) ? "array" : typeof value,
          ]),
        ),
        ...(diagnoseResponseValues && {
          values: sanitizeMetadata(response, knownSecrets, privateKeys),
        }),
      });
      if (count === 3)
        onRepeatedInvalid?.(
          new Error(
            `Received ${count} invalid Zello responses in 10 seconds: ${JSON.stringify(responses)}`,
          ),
        );
    },
  };
}
