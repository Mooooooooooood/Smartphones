import { runTask, type EngineReply, type EngineRequest } from "./engineTasks";

/** Runs the engine on its own thread, so that a long think never freezes the screen. */
const reply = (message: EngineReply) => postMessage(message);

addEventListener("message", async ({ data: { id, task, args } }: MessageEvent<EngineRequest>) => {
  const result = await runTask(task, args, (done, total) => reply({ id, progress: [done, total] }));
  reply({ id, result });
});
