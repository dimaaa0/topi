import { PrismaClient } from "@prisma/client";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { execSync } from "node:child_process";

const prisma = new PrismaClient();
const HOOKS = JSON.parse(await readFile("topi-video/src/hooks.json", "utf8"));

async function getListening(number) {
  const task = await prisma.listening.findFirst({ where: { number } });
  if (!task) throw new Error("Задание не найдено");
  return { task, questionNumber: task.questionNumber ?? task.content.question_number };
}

const getLevel = (q) => (q <= 3 ? 3 : q <= 10 ? 4 : q < 14 ? 5 : 6);

function pickIntro(level, forcedId) {
  if (forcedId) {
    const found = HOOKS.find((h) => h.id === forcedId);
    if (!found) {
      throw new Error(`Неизвестный хук: ${forcedId}. Доступные: ${HOOKS.map((h) => h.id).join(", ")}`);
    }
    return found;
  }
  // Все общие хуки + хук, соответствующий уровню задания
  const pool = HOOKS.filter((h) => !h.id.startsWith("level-") || h.id === `level-${level}`);
  return pool[Math.floor(Math.random() * pool.length)];
}

const number = Number(process.argv[2]);
const forcedIntro = process.argv[3];
if (!Number.isInteger(number)) throw new Error("Укажи номер задания");

const { task, questionNumber } = await getListening(number);
await prisma.$disconnect();

const c = task.content;
if (!c.options) throw new Error("В задании нет вариантов");

const id = `listening-${number}`;
const audio = `topi-video/public/audio/${id}.mp3`;
const props = `topi-video/${id}.json`;

try {
  const res = await fetch(task.audioUrl);
  if (!res.ok) throw new Error("Не удалось скачать аудио");
  await mkdir("topi-video/public/audio", { recursive: true });
  await writeFile(audio, Buffer.from(await res.arrayBuffer()));

  const level = getLevel(questionNumber);
  const intro = pickIntro(level, forcedIntro);
  console.log(`Интро: ${intro.id} — "${intro.top}" / "${intro.accent}"`);

  await writeFile(props, JSON.stringify({
    id,
    audio: `audio/${id}.mp3`,
    requirement: c.question,
    options: c.options.map(String),
    answer: Number(c.answer) - 1,
    audioFrames: 0,
    transcript: c.script.map((l) => l.slice(1).trim()).join("\n"),
    translation: "",
    intro,
  }));

  execSync(`npx remotion render src/index.tsx Full out/${id}.mp4 --props=${id}.json`, {
    cwd: "topi-video",
    stdio: "inherit",
  });
} finally {
  await rm(audio, { force: true });
  await rm(props, { force: true });
}