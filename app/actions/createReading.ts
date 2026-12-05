"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { uploadImageToR2 } from "@/lib/r2";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { flattenReadingJson } from "@/lib/readingJson";

async function assertAdmin() {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Недостаточно прав");
  }
}

export async function createReadingTask(formData: FormData) {
  await assertAdmin();

  const raw = formData.get("json") as string | null;
  const imageFile = formData.get("image") as File | null;

  if (!raw) throw new Error("Отсутствует JSON задания.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Ошибка парсинга JSON. Проверьте кавычки и запятые.");
  }

  const entries = Array.isArray(parsed) ? parsed : [parsed];
  if (entries.length === 0) {
    throw new Error("Массив заданий пуст.");
  }

  const tasks = flattenReadingJson(parsed).map((item) => ({
    questionNumber: item.question_number,
    content: item,
  }));

  let imageUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const buffer = Buffer.from(await imageFile.arrayBuffer());
    const ext = imageFile.name.split(".").pop() || "webp";
    imageUrl = await uploadImageToR2(buffer, `topik-reading-${randomUUID()}.${ext}`, imageFile.type);
  }

  const created = await prisma.$transaction(
    tasks.map(({ questionNumber, content }) =>
      prisma.reading.create({
        data: {
          questionNumber,
          imageUrl,
          content: content as object,
        },
        select: { id: true, number: true, questionNumber: true },
      })
    )
  );

  revalidatePath("/profile");
  revalidatePath("/reading");
  return created;
}

export async function deleteReadingTask(id: string) {
  await assertAdmin();
  await prisma.reading.delete({ where: { id } });
  revalidatePath("/profile");
  revalidatePath("/reading");
}