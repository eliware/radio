export default async function closeChannelSessions(channels) {
  await Promise.allSettled(channels.map(({ session }) => session.close()));
}
