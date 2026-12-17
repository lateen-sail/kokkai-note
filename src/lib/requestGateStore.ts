import { z } from "zod/mini";

const requestGateSchema = z.object({
  // 次に送ってよい時刻
  nextAllowedAt: z.number(),
  // 混雑のあと、送信を止めている時刻
  blockedUntil: z.optional(z.number()),
});

export type RequestGate = z.infer<typeof requestGateSchema>;

// 送ってよい時刻の置き場所と、送信を1件ずつにする仕組み
export type RequestGateStore = {
  runExclusive: <T>(task: () => Promise<T>) => Promise<T>;
  read: () => RequestGate | undefined;
  write: (gate: RequestGate) => void;
};

const STORAGE_KEY = "kokkai-note-request-gate";
// ほかのタブの順番を待つ上限。1件の間隔と応答の上限（kokkaiClient の REQUEST_TIMEOUT_MS）より長くする。
// 裏で休止したタブが、ロックを持ったまま動かなくなることがあるため
const LOCK_TIMEOUT_MS = 40_000;

// 1つのタブか、1回のスクリプトの中だけで間隔を守る
export const createMemoryGateStore = (): RequestGateStore => {
  let last: Promise<unknown> = Promise.resolve();
  let current: RequestGate | undefined;
  return {
    runExclusive: (task) => {
      const result = last.then(task);
      // 失敗しても、次を動かす
      last = result.catch(() => undefined);
      return result;
    },
    read: () => current,
    write: (gate) => {
      current = gate;
    },
  };
};

const readStorage = (): RequestGate | undefined => {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    return requestGateSchema.safeParse(stored).data;
  } catch {
    return undefined;
  }
};

const writeStorage = (gate: RequestGate): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gate));
    return true;
  } catch {
    return false;
  }
};

// ロックを取れたら task を動かす。Web Locks が使えないか、断られるか、待つ上限を過ぎたら、ロックなしで動かす
const runWithLock = async <T>(task: () => Promise<T>): Promise<T> => {
  if (!("locks" in navigator)) return task();
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, LOCK_TIMEOUT_MS);
  let result: Promise<T> | undefined;
  try {
    await navigator.locks.request(
      STORAGE_KEY,
      { signal: controller.signal },
      async () => {
        clearTimeout(timer);
        result = task();
        // task の失敗は、ロックの失敗と分けて呼び出し元へ返す
        await result.catch(() => undefined);
      },
    );
  } catch {
    // result がなければ、ロックを取れていない
    clearTimeout(timer);
  }
  return result ?? task();
};

// 同じブラウザのタブと、読み込み直しの前後で、間隔を共有する（NFR-019）。
// 使えない仕組みがあれば、タブの中だけで守る
export const createBrowserGateStore = (): RequestGateStore => {
  const memory = createMemoryGateStore();
  let canUseStorage = true;
  return {
    runExclusive: (task) => memory.runExclusive(() => runWithLock(task)),
    // 保存できなかったあとは、保存に残る古い値ではなく、タブの中の値を使う
    read: () => (canUseStorage ? readStorage() : undefined) ?? memory.read(),
    write: (gate) => {
      memory.write(gate);
      canUseStorage = writeStorage(gate);
    },
  };
};
