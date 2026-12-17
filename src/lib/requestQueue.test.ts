import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createBrowserGateStore,
  createMemoryGateStore,
} from "@/lib/requestGateStore";
import { BusyError, createRequestQueue } from "@/lib/requestQueue";

// vitest.setup.ts で素通りさせている順番待ちを、本物に戻す
vi.unmock("@/lib/requestQueue");

const INTERVAL_MS = 3000;
const BLOCK_MS = 60_000;
const RESPONSE_MS = 500;

const createQueue = (store = createMemoryGateStore()) =>
  createRequestQueue({ intervalMs: INTERVAL_MS, blockMs: BLOCK_MS, store });

// 応答に時間のかかるリクエスト
const respondAfter = (ms: number) => () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("createRequestQueue", () => {
  it("[1201] 最初のリクエストは待たずに送る", async () => {
    const queue = createQueue();
    const task = vi.fn(() => Promise.resolve("A"));

    const result = queue.enqueue(task);
    await vi.advanceTimersByTimeAsync(0);

    expect(task).toHaveBeenCalledTimes(1);
    await expect(result).resolves.toBe("A");
  });

  it("[1201] 同時に頼んでも、前の応答が返るまで次を送らない", async () => {
    const queue = createQueue();
    // 応答が返らないままのリクエスト
    const taskA = vi.fn(() => new Promise<string>(() => undefined));
    const taskB = vi.fn(() => Promise.resolve("B"));

    void queue.enqueue(taskA);
    void queue.enqueue(taskB);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 2);

    expect(taskA).toHaveBeenCalledTimes(1);
    expect(taskB).not.toHaveBeenCalled();
  });

  it("[1201] 前の応答から intervalMs 以上空けて次を送る", async () => {
    const queue = createQueue();
    const taskA = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          setTimeout(() => {
            resolve("A");
          }, RESPONSE_MS);
        }),
    );
    const taskB = vi.fn(() => Promise.resolve("B"));

    const resultA = queue.enqueue(taskA);
    const resultB = queue.enqueue(taskB);
    await vi.advanceTimersByTimeAsync(RESPONSE_MS);
    await expect(resultA).resolves.toBe("A");

    await vi.advanceTimersByTimeAsync(INTERVAL_MS - 1);
    expect(taskB).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    expect(taskB).toHaveBeenCalledTimes(1);
    await expect(resultB).resolves.toBe("B");
  });

  it("[1201] 前の応答から intervalMs 以上たっていれば、待たずに送る", async () => {
    const queue = createQueue();
    await queue.enqueue(() => Promise.resolve("A"));
    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    const taskB = vi.fn(() => Promise.resolve("B"));

    void queue.enqueue(taskB);
    await vi.advanceTimersByTimeAsync(0);

    expect(taskB).toHaveBeenCalledTimes(1);
  });

  it("[1201] 失敗しても、間隔を空けて次を送る", async () => {
    const queue = createQueue();
    const error = new Error("失敗");
    const taskB = vi.fn(() => Promise.resolve("B"));

    const resultA = queue.enqueue(() => Promise.reject(error));
    const resultB = queue.enqueue(taskB);
    await expect(resultA).rejects.toBe(error);

    await vi.advanceTimersByTimeAsync(INTERVAL_MS - 1);
    expect(taskB).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    await expect(resultB).resolves.toBe("B");
  });

  it("[1201] 頼んだ順に送る", async () => {
    const queue = createQueue();
    const sent: string[] = [];
    const task = (name: string) => () => {
      sent.push(name);
      return Promise.resolve(name);
    };

    const results = Promise.all([
      queue.enqueue(task("A")),
      queue.enqueue(task("B")),
      queue.enqueue(task("C")),
    ]);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 2);

    await expect(results).resolves.toEqual(["A", "B", "C"]);
    expect(sent).toEqual(["A", "B", "C"]);
  });
});

describe("混雑のあとの停止", () => {
  const sendBusy = async (queue: ReturnType<typeof createQueue>) => {
    await expect(
      queue.enqueue(() => Promise.reject(new BusyError("混雑"))),
    ).rejects.toBeInstanceOf(BusyError);
  };

  it("[12003] 混雑の応答から60秒は、送らずに BusyError で失敗する", async () => {
    const queue = createQueue();
    await sendBusy(queue);
    const task = vi.fn(() => Promise.resolve("A"));

    await vi.advanceTimersByTimeAsync(BLOCK_MS - 1);
    await expect(queue.enqueue(task)).rejects.toBeInstanceOf(BusyError);
    expect(task).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(queue.enqueue(task)).resolves.toBe("A");
  });

  it("[12003] 待っていたリクエストも、混雑の応答のあとは送らない", async () => {
    const queue = createQueue();
    const task = vi.fn(() => Promise.resolve("A"));
    const busy = sendBusy(queue);
    const waiting = expect(queue.enqueue(task)).rejects.toBeInstanceOf(
      BusyError,
    );

    await busy;
    await waiting;
    expect(task).not.toHaveBeenCalled();
  });

  it("[12003] ほかの失敗では止めない", async () => {
    const queue = createQueue();
    await expect(
      queue.enqueue(() => Promise.reject(new Error("失敗"))),
    ).rejects.toThrow("失敗");

    const result = queue.enqueue(() => Promise.resolve("A"));
    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    await expect(result).resolves.toBe("A");
  });
});

// 同じブラウザのタブは、localStorage と Web Locks を共有し、順番待ちは別々に持つ
describe("タブをまたぐ間隔", () => {
  // jsdom にないため、名前ごとに1つずつ動かす Web Locks の代わりを置く
  const stubLocks = () => {
    let last: Promise<unknown> = Promise.resolve();
    vi.stubGlobal("navigator", {
      locks: {
        request: (
          _name: string,
          _options: LockOptions,
          task: () => Promise<unknown>,
        ) => {
          const result = last.then(task);
          last = result.catch(() => undefined);
          return result;
        },
      },
    });
  };

  it("[12001] 2つのタブで同時に頼んでも、1件ずつ、前の応答から3秒以上空けて送る", async () => {
    stubLocks();
    const [tabA, tabB] = [
      createQueue(createBrowserGateStore()),
      createQueue(createBrowserGateStore()),
    ];
    const taskA = vi.fn(respondAfter(RESPONSE_MS));
    const taskB = vi.fn(() => Promise.resolve("B"));

    void tabA.enqueue(taskA);
    void tabB.enqueue(taskB);
    await vi.advanceTimersByTimeAsync(RESPONSE_MS + INTERVAL_MS - 1);
    expect(taskA).toHaveBeenCalledTimes(1);
    expect(taskB).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(taskB).toHaveBeenCalledTimes(1);
  });

  it("[12002] 応答の前に読み込み直しても、送った時刻から3秒空ける", async () => {
    // 読み込み直すと、応答を受け取らずに順番待ちが作り直される
    void createQueue(createBrowserGateStore()).enqueue(
      () => new Promise(() => undefined),
    );
    await vi.advanceTimersByTimeAsync(1000);
    const task = vi.fn(() => Promise.resolve("A"));

    void createQueue(createBrowserGateStore()).enqueue(task);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS - 1001);
    expect(task).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("[12003] 1つのタブで混雑の応答を受けると、ほかのタブも止める", async () => {
    await expect(
      createQueue(createBrowserGateStore()).enqueue(() =>
        Promise.reject(new BusyError("混雑")),
      ),
    ).rejects.toBeInstanceOf(BusyError);
    const task = vi.fn(() => Promise.resolve("A"));

    await expect(
      createQueue(createBrowserGateStore()).enqueue(task),
    ).rejects.toBeInstanceOf(BusyError);
    expect(task).not.toHaveBeenCalled();
  });

  it("[12003] 待つ間と応答の間に、ほかのタブが止めたら、その停止に従い、消さない", async () => {
    // Web Locks がないと、2つのタブの送信が重なることがある
    const busy = () =>
      createQueue(createBrowserGateStore()).enqueue(() =>
        respondAfter(RESPONSE_MS)().then(() => {
          throw new BusyError("混雑");
        }),
      );
    const tabA = busy().catch((error: unknown) => error);
    const waitingTask = vi.fn(() => Promise.resolve("B"));
    const tabB = createQueue(createBrowserGateStore())
      .enqueue(waitingTask)
      .catch((error: unknown) => error);

    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(await tabA).toBeInstanceOf(BusyError);
    expect(await tabB).toBeInstanceOf(BusyError);
    expect(waitingTask).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(BLOCK_MS);
    const slow = createQueue(createBrowserGateStore()).enqueue(
      respondAfter(INTERVAL_MS * 2),
    );
    await vi.advanceTimersByTimeAsync(0);
    const other = busy().catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 2);
    await Promise.all([slow, other]);

    await expect(
      createQueue(createBrowserGateStore()).enqueue(waitingTask),
    ).rejects.toBeInstanceOf(BusyError);
  });

  it("[12001] 端末の時計が少し戻っても、3秒空けて送る", async () => {
    const queue = createQueue();
    await queue.enqueue(() => Promise.resolve("A"));
    vi.setSystemTime(Date.now() - 50);
    const task = vi.fn(() => Promise.resolve("B"));

    void queue.enqueue(task);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS - 1);
    expect(task).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("[12005] ほかのタブがロックを持ったまま止まっていても、待ち続けずに送る", async () => {
    vi.stubGlobal("navigator", {
      locks: {
        request: (_name: string, { signal }: { signal: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () => {
              reject(new DOMException("", "AbortError"));
            });
          }),
      },
    });
    const task = vi.fn(() => Promise.resolve("A"));

    void createQueue(createBrowserGateStore()).enqueue(task);
    await vi.advanceTimersByTimeAsync(39_999);
    expect(task).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      "ずっと先の時刻",
      JSON.stringify({ nextAllowedAt: 9e15, blockedUntil: 9e15 }),
    ],
    ["読めない値", "{"],
    ["違う形", JSON.stringify({ nextAllowedAt: "3000" })],
  ])("[12002] 保存が%sでも、待ち続けずに送る", async (_, stored) => {
    localStorage.setItem("kokkai-note-request-gate", stored);
    const task = vi.fn(() => Promise.resolve("A"));

    void createQueue(createBrowserGateStore()).enqueue(task);
    await vi.advanceTimersByTimeAsync(0);

    expect(task).toHaveBeenCalledTimes(1);
  });
});

describe("使えない仕組みがあるブラウザ", () => {
  const expectInterval = async () => {
    const queue = createQueue(createBrowserGateStore());
    const taskA = vi.fn(() => Promise.resolve("A"));
    const taskB = vi.fn(() => Promise.resolve("B"));

    void queue.enqueue(taskA);
    void queue.enqueue(taskB);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS - 1);
    expect(taskA).toHaveBeenCalledTimes(1);
    expect(taskB).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(taskB).toHaveBeenCalledTimes(1);
  };

  it("[12005] Web Locks がなくても、タブの中では3秒空けて送る", async () => {
    vi.stubGlobal("navigator", {});
    await expectInterval();
  });

  it("[12005] Web Locks が断られても、タブの中では3秒空けて送る", async () => {
    vi.stubGlobal("navigator", {
      locks: {
        request: () => Promise.reject(new DOMException("", "SecurityError")),
      },
    });
    await expectInterval();
  });

  it("[12005] localStorage が読み書きできなくても、タブの中では3秒空けて送る", async () => {
    const deny = () => {
      throw new DOMException("", "SecurityError");
    };
    vi.stubGlobal("localStorage", {
      getItem: deny,
      setItem: deny,
      clear: () => undefined,
    });
    await expectInterval();
  });
});
