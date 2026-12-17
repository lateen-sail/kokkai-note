import type { RequestGateStore } from "@/lib/requestGateStore";

export type RequestQueueOptions = {
  intervalMs: number;
  // 混雑の応答のあと、送らない時間
  blockMs: number;
  store: RequestGateStore;
};

export type RequestQueue = {
  enqueue: <T>(task: () => Promise<T>) => Promise<T>;
};

// 提供元の混雑や遮断を表す。task が投げると送信を止め、止めている間に求められたときも投げる
export class BusyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BusyError";
  }
}

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// time までの残り。maxMs より先の時刻は、端末の時計が戻ったものとみなして使わない
const restUntil = (time: number | undefined, maxMs: number): number => {
  if (time === undefined) return 0;
  const restMs = time - Date.now();
  return restMs > maxMs ? 0 : Math.max(restMs, 0);
};

// 前のリクエストが終わってから次を始め、応答から intervalMs 以上空ける。失敗した応答も1件として数える。
// 混雑の応答のあとは、blockMs のあいだ送らずに失敗させる（NFR-019）
export const createRequestQueue = ({
  intervalMs,
  blockMs,
  store,
}: RequestQueueOptions): RequestQueue => {
  const send = async <T>(task: () => Promise<T>): Promise<T> => {
    const gate = store.read();
    if (restUntil(gate?.blockedUntil, blockMs) > 0) {
      throw new BusyError("混雑のため、送信を止めています");
    }
    const restMs = restUntil(gate?.nextAllowedAt, intervalMs);
    if (restMs > 0) await wait(restMs);
    // 応答の前にタブを閉じても間隔が残るよう、送る前にも書く
    store.write({ nextAllowedAt: Date.now() + intervalMs });
    let blockedUntil: number | undefined;
    try {
      return await task();
    } catch (error) {
      if (error instanceof BusyError) blockedUntil = Date.now() + blockMs;
      throw error;
    } finally {
      store.write({
        nextAllowedAt: Date.now() + intervalMs,
        ...(blockedUntil === undefined ? {} : { blockedUntil }),
      });
    }
  };

  return { enqueue: (task) => store.runExclusive(() => send(task)) };
};
