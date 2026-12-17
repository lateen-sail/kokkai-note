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

// 端末の時計が少し戻っても間隔を守れるよう、残りは maxMs までとして待つ。
// 大きく戻ったときは、止まり続けないよう、保存した時刻を使わない
const MAX_CLOCK_SHIFT_RATIO = 2;

// time までの残り
const restUntil = (time: number | undefined, maxMs: number): number => {
  if (time === undefined) return 0;
  const restMs = time - Date.now();
  if (restMs > maxMs * MAX_CLOCK_SHIFT_RATIO) return 0;
  return Math.min(Math.max(restMs, 0), maxMs);
};

// 前のリクエストが終わってから次を始め、応答から intervalMs 以上空ける。失敗した応答も1件として数える。
// 混雑の応答のあとは、blockMs のあいだ送らずに失敗させる（NFR-019）
export const createRequestQueue = ({
  intervalMs,
  blockMs,
  store,
}: RequestQueueOptions): RequestQueue => {
  const isBlocked = (): boolean =>
    restUntil(store.read()?.blockedUntil, blockMs) > 0;
  const throwIfBlocked = () => {
    if (isBlocked()) throw new BusyError("混雑のため、送信を止めています");
  };

  const send = async <T>(task: () => Promise<T>): Promise<T> => {
    throwIfBlocked();
    const restMs = restUntil(store.read()?.nextAllowedAt, intervalMs);
    if (restMs > 0) {
      await wait(restMs);
      // ロックを使えないと、待つ間にほかのタブが混雑の応答を受けることがある
      throwIfBlocked();
    }
    // 応答の前にタブを閉じても間隔が残るよう、送る前にも書く
    store.write({ nextAllowedAt: Date.now() + intervalMs });
    let isBusy = false;
    try {
      return await task();
    } catch (error) {
      isBusy = error instanceof BusyError;
      throw error;
    } finally {
      // 応答を待つ間に、ほかのタブが書いた停止は消さない
      const blockedUntil = isBusy
        ? Date.now() + blockMs
        : store.read()?.blockedUntil;
      store.write({
        nextAllowedAt: Date.now() + intervalMs,
        ...(blockedUntil === undefined ? {} : { blockedUntil }),
      });
    }
  };

  return { enqueue: (task) => store.runExclusive(() => send(task)) };
};
