export type FlatReadingItem = {
  question_number: number;
  question: string;
  instruction?: string;
  passage: string | string[];
  options: Array<string | number>;
  answer: number;
  [key: string]: unknown;
};

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function passageIsValid(p: unknown) {
  return typeof p === "string"
    ? Boolean(p.trim())
    : Array.isArray(p) &&
        p.length > 0 &&
        p.every((l) => typeof l === "string") &&
        p.some((l) => (l as string).trim());
}

function checkQuestion(q: Record<string, unknown>, prefix: string) {
  if (typeof q.question !== "string" || !q.question.trim()) {
    throw new Error(`${prefix}нужно поле "question" (строка).`);
  }
  if (
    q.given_sentence !== undefined &&
    (typeof q.given_sentence !== "string" || !q.given_sentence.trim())
  ) {
    throw new Error(`${prefix}"given_sentence" должен быть непустой строкой.`);
  }
  if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) {
    throw new Error(`${prefix}"options" должен быть массивом из 2–4 вариантов.`);
  }
  const answer = Number(q.answer);
  if (!Number.isInteger(answer) || answer < 1 || answer > q.options.length) {
    throw new Error(`${prefix}"answer" должен быть номером правильного варианта (от 1).`);
  }
  return { question: q.question, options: q.options, answer };
}

/**
 * Поддерживает два формата (объект или массив объектов):
 * 1) плоский: { question_number, question, passage, options, answer }
 * 2) составной: { question_number, instruction, passage, questions: [{ question, options, answer }] }
 * Составной разворачивается в несколько плоских заданий.
 */
export function flattenReadingJson(parsed: unknown): FlatReadingItem[] {
  const entries = Array.isArray(parsed) ? parsed : [parsed];
  if (entries.length === 0) throw new Error("Массив заданий пуст.");

  return entries.flatMap((entry, i) => {
    const prefix = entries.length > 1 ? `Задание #${i + 1}: ` : "";

    if (!isObj(entry)) {
      throw new Error(`${prefix}ожидался объект с данными задания.`);
    }

    const questionNumber = Number(entry.question_number);
    if (!Number.isInteger(questionNumber) || questionNumber < 1) {
      throw new Error(`${prefix}"question_number" должен быть целым числом от 1.`);
    }

    if (!passageIsValid(entry.passage)) {
      throw new Error(`${prefix}"passage" должен быть непустой строкой или массивом строк.`);
    }

    // Плоский формат
    if (entry.questions === undefined) {
      const q = checkQuestion(entry, prefix);
      return [{ ...entry, ...q, question_number: questionNumber } as FlatReadingItem];
    }

    // Составной формат
    const { questions, ...base } = entry;
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error(`${prefix}"questions" должен быть непустым массивом.`);
    }

    return questions.map((raw, j) => {
      const p = `${prefix}вопрос #${j + 1}: `;
      if (!isObj(raw)) throw new Error(`${p}ожидался объект.`);
      const q = checkQuestion(raw, p);
      return { ...base, ...raw, ...q, question_number: questionNumber } as FlatReadingItem;
    });
  });
}