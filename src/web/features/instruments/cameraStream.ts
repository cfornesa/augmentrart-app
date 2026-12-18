// Concurrent consumers share the pending permission request as well as the stream.
export function sharedCamera(open: () => Promise<MediaStream>) {
  const consumers = new Map<string, number>();
  let pending: Promise<MediaStream> | null = null;
  let stream: MediaStream | null = null;
  function close() {
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  }
  return {
    async acquire(consumer: string) {
      consumers.set(consumer, (consumers.get(consumer) ?? 0) + 1);
      if (!pending && !stream) {
        pending = open().then(value => {
          stream = value;
          if (!consumers.size) close();
          return value;
        }).finally(() => { pending = null; });
      }
      try { return stream ?? await pending!; }
      catch (error) { this.release(consumer); throw error; }
    },
    release(consumer: string) {
      const count = consumers.get(consumer) ?? 0;
      if (count <= 1) consumers.delete(consumer);
      else consumers.set(consumer, count - 1);
      if (!consumers.size) close();
    },
  };
}
