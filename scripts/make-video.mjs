import { PrismaClient } from "@prisma/client";
import { writeFile, mkdir } from "node:fs/promises";
import { execSync } from "node:child_process";

const number = Number(process.argv[2]);
if (!Number.isInteger(number)) throw new Error("Укажи номер задания");

const prisma = new PrismaClient();
const task = await prisma.listening.findFirst({ where: { number } });
await prisma.$disconnect();

const c = task?.content;
if (!c?.options) throw new Error("Задание не найдено или в нём нет вариантов");

const id = `listening-${number}`;
const res = await fetch(task.audioUrl);
if (!res.ok) throw new Error("Не удалось скачать аудио");
await mkdir("topi-video/public/audio", { recursive: true });
await writeFile(`topi-video/public/audio/${id}.mp3`, Buffer.from(await res.arrayBuffer()));

await writeFile(`topi-video/${id}.json`, JSON.stringify({
  id,
  audio: `audio/${id}.mp3`,
  requirement: c.question,
  options: c.options.map(String),
  answer: Number(c.answer) - 1, // в базе 1–4, в видео 0–3
  audioFrames: 0, // посчитает listeningMeta
  transcript: c.script.map((l) => l.slice(1).trim()).join("\n"),
}));

execSync(`npx remotion render src/index.tsx Listening out/${id}.mp4 --props=${id}.json`, {
  cwd: "topi-video",
  stdio: "inherit",
});