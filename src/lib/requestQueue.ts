export type RequestQueueOptions = {
  intervalMs: number;
};

export type RequestQueue = {
  enqueue: <T>(task: () => Promise<T>) => Promise<T>;
};

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// 前のリクエストが終わってから次を始め、応答から intervalMs 以上空ける。失敗した応答も1件として数える。
// 頼んだ順に送る
export const createRequestQueue = ({
  intervalMs,
}: RequestQueueOptions): RequestQueue => {
  let last: Promise<unknown> = Promise.resolve();
  let lastSettledAt: number | undefined;

  const run = async <T>(task: () => Promise<T>): Promise<T> => {
    const restMs =
      lastSettledAt === undefined
        ? 0
        : lastSettledAt + intervalMs - performance.now();
    if (restMs > 0) await wait(restMs);
    try {
      return await task();
    } finally {
      lastSettledAt = performance.now();
    }
  };

  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const result = last.then(() => run(task));
    // 失敗しても、次を送る
    last = result.catch(() => undefined);
    return result;
  };

  return { enqueue };
};
