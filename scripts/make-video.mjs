import { PrismaClient } from "@prisma/client";
import { writeFile, mkdir, rm } from "node:fs/promises";
import { execSync } from "node:child_process";

// тип задания в базе -> номера вопросов в TOPIK
const RANGES = {
  1: [1, 2],
  2: [3, 3],
  3: [4, 8],
  4: [9, 12],
  5: [13, 16],
  6: [17, 20],
  7: [21, 22],
  8: [23, 24],
  9: [25, 26],
  10: [27, 28],
  11: [29, 30],
  12: [31, 32],
  13: [33, 34],
};

const number = Number(process.argv[2]);
if (!Number.isInteger(number)) throw new Error("Укажи номер задания из базы");

const prisma = new PrismaClient();
const task = await prisma.listening.findFirst({ where: { number } });
await prisma.$disconnect();

const c = task?.content;
if (!c?.options) throw new Error("Задание не найдено или в нём нет вариантов");

const [from, to] = RANGES[c.question_number] ?? [];
const examNumber =
  process.argv[3] ?? c.exam_number ?? (from === to ? from : `${from}–${to}`);

const id = `listening-${number}`;
const audio = `topi-video/public/audio/${id}.mp3`;
const props = `topi-video/${id}.json`;
const intro =
  from <= 20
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
      examNumber: from ? String(examNumber) : "",
      audio: `audio/${id}.mp3`,
      requirement: c.question,
      options: c.options.map(String),
      answer: Number(c.answer) - 1,
      audioFrames: 0,
      transcript: c.script.map((l) => l.slice(1).trim()).join("\n"),
    }),
  );

  execSync(
    `npx remotion render src/index.tsx Listening out/${id}.mp4 --props=${id}.json`,
    {
      cwd: "topi-video",
      stdio: "inherit",
    },
  );
} finally {
  await rm(audio, { force: true });
  await rm(props, { force: true });
}
