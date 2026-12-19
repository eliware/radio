import createBroadcastifyOutput from "./output.mjs";
import getBroadcastifySettings from "./settings.mjs";
import createBroadcastifyStream from "./stream.mjs";
import createBroadcastifySupervisor from "./supervisor.mjs";

export default async function createBroadcastifyRuntime(
  configs,
  createStream = createBroadcastifyStream,
  onError = () => {},
  createSupervisor = createBroadcastifySupervisor,
) {
  const outputs = [];
  try {
    for (const config of configs) {
      const settings = getBroadcastifySettings(config);
      const supervisor = createSupervisor(settings, { onError });
      try {
        const stream = createStream(settings, {
          onError,
          getChild: () => supervisor.child,
        });
        outputs.push(createBroadcastifyOutput(config.CHANNEL, stream, supervisor));
      } catch (error) {
        await Promise.resolve(supervisor.close()).catch(onError);
        throw error;
      }
    }
  } catch (error) {
    await Promise.allSettled(outputs.map((output) => output.close()));
    throw error;
  }
  return {
    outputs,
    ready: () => outputs.every((output) => output.ready()),
    status: (channels) => {
      const outputByChannel = new Map(outputs.map((output) => [output.channel, output]));
      return Object.fromEntries(
        channels.map(({ name }) => [
          name,
          outputByChannel.get(name)?.status() ?? { state: "disabled" },
        ]),
      );
    },
    close: () => Promise.allSettled(outputs.map((output) => output.close())),
  };
}
