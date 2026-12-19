export default function createBroadcastifyOutput(channel, stream, supervisor) {
  return {
    channel,
    write: stream.write,
    ready: supervisor.ready,
    status: supervisor.status,
    close: async () => {
      const results = await Promise.allSettled(
        [stream.close, supervisor.close].map((close) => Promise.resolve().then(() => close())),
      );
      const failure = results.find(({ status }) => status === "rejected");
      if (failure) throw failure.reason;
    },
  };
}
