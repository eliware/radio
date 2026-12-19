const maxBufferedBytes = 96000;

export default function createBroadcastifyPipePump({ getChild, nextPcm, onError }) {
  let reportedPipeIssue = false;
  let failedChild;

  return () => {
    const child = getChild();
    if (!child) return false;
    if (child === failedChild) return false;
    if (child.stdin.writableLength > maxBufferedBytes) {
      if (!reportedPipeIssue) onError(new Error("Broadcastify audio pipe is congested"));
      reportedPipeIssue = true;
      return true;
    }
    if (!child.stdin.writable) {
      if (!reportedPipeIssue) onError(new Error("Broadcastify audio pipe is not writable"));
      reportedPipeIssue = true;
      return true;
    }
    reportedPipeIssue = false;
    const pcm = nextPcm();
    try {
      child.stdin.write(pcm);
    } catch (error) {
      failedChild = child;
      onError(new Error("Broadcastify audio pipe write failed"));
      if (typeof child.stdin.destroy === "function") child.stdin.destroy(error);
    }
    return true;
  };
}
