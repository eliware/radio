export default function closeTransmission({
  isClosed,
  markClosed,
  idle,
  start,
  recovery,
  end,
  sender,
}) {
  return async function close() {
    if (isClosed()) return;
    markClosed();
    idle.reset();
    start.close();
    recovery.cancelAbandonedStop();
    if (start.isStarting) await start.wait();
    try {
      await recovery.stopAbandoned();
      await end(true);
      await recovery.stopAbandoned();
    } finally {
      sender.close();
    }
  };
}
