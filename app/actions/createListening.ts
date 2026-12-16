"use server";

import { uploadAudioToR2, uploadImageToR2 } from "@/lib/r2";
import { generateDialogueAudio } from "@/lib/tts";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { flattenListeningJson } from "@/lib/listeningJson";

export async function createListeningTask(formData: FormData) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Недостаточно прав");
  }

  const rawJsonString = formData.get("json") as string;
  const imageFile = formData.get("image") as File | null;
  const customImageId = formData.get("imageId") as string | null;

  if (!rawJsonString) throw new Error("Отсутствует JSON с данными задания.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonString);
  } catch {
    throw new Error("Ошибка парсинга JSON. Проверьте кавычки и запятые.");
  }

  // Валидируем всё ДО платной генерации аудио
  const groups = flattenListeningJson(parsed);

  // Картинка одна на весь запрос
  let finalImageUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const buffer = Buffer.from(await imageFile.arrayBuffer());
    const extension = imageFile.name.split(".").pop();
    const filename = customImageId
      ? `${customImageId}.${extension}`
      : `topik-img-${randomUUID()}.${extension}`;
    finalImageUrl = await uploadImageToR2(buffer, filename, imageFile.type);
  } else if (customImageId) {
    finalImageUrl = customImageId;
  }

  const rows: { audioUrl: string; questionNumber: number; content: object }[] = [];
  for (const group of groups) {
    // одно аудио на скрипт, общее для всех подвопросов
    const audioBuffer = await generateDialogueAudio(group[0].script);
    const audioUrl = await uploadAudioToR2(audioBuffer, `topik-task-${randomUUID()}.mp3`);
    for (const item of group) {
      if (finalImageUrl) item.imageId = finalImageUrl;
      rows.push({ audioUrl, questionNumber: item.question_number, content: item });
    }
  }

  // Одна транзакция => number идут подряд, пары 21/22 не разъезжаются
  const created = await prisma.$transaction(
    rows.map((r) =>
      prisma.listening.create({
        data: {
          audioUrl: r.audioUrl,
          imageUrl: finalImageUrl,
          content: r.content,
          questionNumber: r.questionNumber,
        },
      }),
    ),
  );

  revalidatePath("/listening");
  return created[0];
}