import createInvalidResponseTracker from "./response-diagnostics.mjs";
import createResponseDiagnostics from "./diagnostics.mjs";
import { logger } from "../logger.mjs";

export default function listenForZelloResponses(
  socket,
  isActive,
  waiting,
  onRepeatedInvalid,
  diagnoseResponseValues = false,
  log = logger,
  now = Date.now,
) {
  const invalidTracker = createInvalidResponseTracker({
    diagnoseResponseValues,
    onRepeatedInvalid,
  });
  const diagnostics = createResponseDiagnostics({ diagnoseResponseValues, log, now });
  const onMessage = (data) => {
    if (!isActive()) return;
    let response;
    try {
      response = JSON.parse(data.toString());
    } catch {
      return;
    }
    if (!response || typeof response !== "object" || Array.isArray(response)) return;
    const sequence =
      typeof response.seq === "number"
        ? response.seq
        : typeof response.seq === "string" && /^\d+$/.test(response.seq)
          ? Number(response.seq)
          : NaN;
    if (!Number.isSafeInteger(sequence)) return;
    const pending = waiting.get(sequence);
    if (!pending) return;
    waiting.delete(sequence);
    clearTimeout(pending.timer);
    if (typeof response.success !== "boolean" && typeof response.error !== "string") {
      invalidTracker.record(response, pending, sequence);
      pending.reject(new Error("Invalid Zello response"));
    } else if (response.success === true) pending.resolve(response);
    else {
      invalidTracker.reset();
      diagnostics.commandError(response, pending);
      pending.reject(new Error(response.error ?? "Zello request failed"));
    }
    if (response.success === true) invalidTracker.reset();
  };
  socket.on("message", onMessage);
  return () => socket.off("message", onMessage);
}
