export type FlatListeningItem = {
  question_number: number;
  script: string[];
  question: string;
  options?: Array<string | number>;
  answer: number;
  instruction?: string;
  exam_number?: number;
  imageId?: string;
  [key: string]: unknown;
};

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function checkQuestion(q: Record<string, unknown>, prefix: string) {
  if (typeof q.question !== "string" || !q.question.trim()) {
    throw new Error(`${prefix}нужно поле "question" (строка).`);
  }
  const hasOptions = q.options !== undefined;
  if (hasOptions) {
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) {
      throw new Error(`${prefix}"options" должен быть массивом из 2–4 вариантов.`);
    }
  }
  const max = hasOptions ? (q.options as unknown[]).length : 4;
  const answer = Number(q.answer);
  if (!Number.isInteger(answer) || answer < 1 || answer > max) {
    throw new Error(`${prefix}"answer" должен быть номером правильного варианта (от 1).`);
  }
  return { question: q.question, answer, ...(hasOptions ? { options: q.options as Array<string | number> } : {}) };
}

/**
 * Форматы (объект или массив объектов):
 * 1) плоский:   { question_number, script, question, options?, answer }
 * 2) составной: { question_number, instruction, script, questions: [{ number?, question, options, answer }] }
 * Составной разворачивается в несколько плоских заданий с общим script.
 * Возвращает группы: одна группа = один скрипт = одно аудио.
 */
export function flattenListeningJson(parsed: unknown): FlatListeningItem[][] {
  const entries = Array.isArray(parsed) ? parsed : [parsed];
  if (entries.length === 0) throw new Error("Массив заданий пуст.");

  return entries.map((entry, i) => {
    const prefix = entries.length > 1 ? `Задание #${i + 1}: ` : "";
    if (!isObj(entry)) throw new Error(`${prefix}ожидался объект с данными задания.`);

    const qn = Number(entry.question_number);
    if (!Number.isInteger(qn) || qn < 1) {
      throw new Error(`${prefix}"question_number" должен быть целым числом от 1.`);
    }
    if (
      !Array.isArray(entry.script) ||
      entry.script.length === 0 ||
      !entry.script.every((l) => typeof l === "string")
    ) {
      throw new Error(`${prefix}"script" должен быть непустым массивом строк.`);
    }

    if (entry.questions === undefined) {
      const q = checkQuestion(entry, prefix);
      return [{ ...entry, ...q, question_number: qn } as FlatListeningItem];
    }

    const { questions, ...base } = entry;
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error(`${prefix}"questions" должен быть непустым массивом.`);
    }
    return questions.map((raw, j) => {
      const p = `${prefix}вопрос #${j + 1}: `;
      if (!isObj(raw)) throw new Error(`${p}ожидался объект.`);
      const q = checkQuestion(raw, p);
      const { number, ...rest } = raw;
      return {
        ...base,
        ...rest,
        ...q,
        exam_number: typeof number === "number" ? number : undefined,
        question_number: qn,
      } as FlatListeningItem;
    });
  });
}