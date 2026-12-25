import { PrismaClient } from "@prisma/client";
import { writeFile, mkdir, rm } from "node:fs/promises";
import { execSync } from "node:child_process";

const number = Number(process.argv[2]);
if (!Number.isInteger(number)) throw new Error("Укажи номер задания из базы");

const prisma = new PrismaClient();
const task = await prisma.listening.findFirst({ where: { number } });
await prisma.$disconnect();

const c = task?.content;
if (!c?.options) throw new Error("Задание не найдено или в нём нет вариантов");

const id = `listening-${number}`;
const audio = `topi-video/public/audio/${id}.mp3`;
const props = `topi-video/${id}.json`;
const intro =
  c.question_number <= 6
    ? { id: "level-3", top: "Потянешь 3급", accent: "на слух?" }
    : { id: "last-phrase", top: "90% валятся", accent: "на последней фразе" };

try {
  const res = await fetch(task.audioUrl);
  if (!res.ok) throw new Error("Не удалось скачать аудио");
  await mkdir("topi-video/public/audio", { recursive: true });
  await writeFile(audio, Buffer.from(await res.arrayBuffer()));

  await writeFile(
    props,
    JSON.stringify({
      intro,
      id,
      audio: `audio/${id}.mp3`,
      requirement: c.question,
      options: c.options.map(String),
      answer: Number(c.answer) - 1,
      audioFrames: 0,
      transcript: c.script.map((l) => l.slice(1).trim()).join("\n"),
    }),
  );

  // Full = интро + задание + аутро
  execSync(
    `npx remotion render src/index.tsx Full out/${id}.mp4 --props=${id}.json`,
    {
      cwd: "topi-video",
      stdio: "inherit",
    },
  );
} finally {
  await rm(audio, { force: true });
  await rm(props, { force: true });
}