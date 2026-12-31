import { runTask, type ENGINE_TASKS, type EngineReply, type EngineRequest, type EngineTask } from "./engineTasks";

type Args<T extends EngineTask> = T extends "review"
  ? [moves: Parameters<(typeof ENGINE_TASKS)["review"]>[0], opts: Parameters<(typeof ENGINE_TASKS)["review"]>[1]]
  : Parameters<(typeof ENGINE_TASKS)[T]>;
type Result<T extends EngineTask> = Awaited<ReturnType<(typeof ENGINE_TASKS)[T]>>;
type Progress = (done: number, total: number) => void;
interface Waiting extends EngineRequest { resolve: (result: unknown) => void; onProgress?: Progress }

/** Seconds of silence before a worker counts as dead. The slowest answer takes about two on a slow phone. */
const PATIENCE = 5;

/**
 * An engine with its own thread. Each owner (a match, a review) makes one, so stopping it
 * never cuts off somebody else's question. Nothing is started before the first question.
 */
export function createEngine() {
  let worker: Worker | null = null;
  let noWorker = typeof Worker === "undefined";
  let watch: ReturnType<typeof setInterval> | undefined;
  let silence = 0;
  let nextId = 0;
  const waiting = new Map<number, Waiting>();

  const answerHere = ({ id, task, args, resolve, onProgress }: Waiting) =>
    void runTask(task, args, onProgress).then((result) => { if (waiting.delete(id)) resolve(result); });

  const close = () => {
    clearInterval(watch);
    waiting.clear();
    worker?.terminate();
    worker = null;
  };

  /** The worker can't be loaded, crashed or went silent: a frozen second beats a bot that never moves. */
  const giveUp = () => {
    const questions = [...waiting.values()];
    console.warn("The chess engine lost its own thread and thinks on the screen's.");
    close();
    noWorker = true;
    for (const question of questions) {
      waiting.set(question.id, question);
      answerHere(question);
    }
  };

  function start(): Worker {
    const w = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
    // Counted in ticks, so the time a phone spends asleep is not held against the worker.
    watch = setInterval(() => { if (waiting.size && ++silence >= PATIENCE) giveUp(); }, 1000);
    w.onmessage = ({ data }: MessageEvent<EngineReply>) => {
      silence = 0;
      const question = waiting.get(data.id);
      if ("progress" in data) return question?.onProgress?.(...data.progress);
      waiting.delete(data.id);
      question?.resolve(data.result);
    };
    w.onerror = giveUp;
    return w;
  }

  return {
    run<T extends EngineTask>(task: T, ...rest: [...Args<T>, onProgress?: Progress]): Promise<Result<T>> {
      const onProgress = typeof rest.at(-1) === "function" ? (rest.pop() as Progress) : undefined;
      return new Promise((resolve) => {
        const question: Waiting = { id: nextId++, task, args: rest, resolve: resolve as (r: unknown) => void, onProgress };
        waiting.set(question.id, question);
        try {
          if (!noWorker) worker ??= start();
        } catch {
          noWorker = true;
        }
        if (!worker) return answerHere(question);
        silence = 0;
        worker.postMessage({ id: question.id, task, args: rest } satisfies EngineRequest);
      });
    },
    /** Drop every open question. Their promises stay open on purpose: nobody is waiting any more. */
    stop: () => { if (waiting.size) close(); },
    /** The same, and give the thread back. The next question starts a new one. */
    close,
  };
}
