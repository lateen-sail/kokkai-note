export type RequestQueueOptions = {
  intervalMs: number;
};

// 高い順。low は、利用者の操作を待たせたくない裏の取得に付ける。
// lowest は、件数が多く、ほかの裏の取得も待たせたくないものに付ける
const PRIORITIES = ["normal", "low", "lowest"] as const;

export type RequestPriority = (typeof PRIORITIES)[number];

export type EnqueueOptions = {
  priority?: RequestPriority;
};

export type RequestQueue = {
  enqueue: <T>(task: () => Promise<T>, options?: EnqueueOptions) => Promise<T>;
};

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// 前のリクエストが終わってから次を始め、応答から intervalMs 以上空ける。失敗した応答も1件として数える。
// 待っている中では、優先度の高いものを先に送り、同じ優先度では頼んだ順に送る
export const createRequestQueue = ({
  intervalMs,
}: RequestQueueOptions): RequestQueue => {
  const waiting: Record<RequestPriority, (() => Promise<void>)[]> = {
    normal: [],
    low: [],
    lowest: [],
  };
  let isRunning = false;
  let lastSettledAt: number | undefined;

  const hasWaiting = (): boolean =>
    PRIORITIES.some((priority) => waiting[priority].length > 0);

  const takeNext = () => {
    const priority = PRIORITIES.find((key) => waiting[key].length > 0);
    return priority === undefined ? undefined : waiting[priority].shift();
  };

  const waitInterval = async (): Promise<void> => {
    if (lastSettledAt === undefined) return;
    const restMs = lastSettledAt + intervalMs - performance.now();
    if (restMs > 0) await wait(restMs);
  };

  const runAll = async (): Promise<void> => {
    isRunning = true;
    // 同じ時に頼まれたものがそろってから選ぶ
    await Promise.resolve();
    while (hasWaiting()) {
      await waitInterval();
      // 待っている間に頼まれた通常のものも先に送れるよう、送る直前に選ぶ
      const run = takeNext();
      await run?.();
      lastSettledAt = performance.now();
    }
    isRunning = false;
  };

  const enqueue = <T>(
    task: () => Promise<T>,
    { priority = "normal" }: EnqueueOptions = {},
  ): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      waiting[priority].push(async () => {
        try {
          resolve(await task());
        } catch (error) {
          // 呼び出し元へ、投げられたものをそのまま渡す
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          reject(error);
        }
      });
      if (!isRunning) void runAll();
    });

  return { enqueue };
};
