import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { connection } from "next/server";
import { Suspense } from "react";
import ListeningClientView from "../../components/ListeningClientView";

export default function ListeningPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Загрузка...</div>}>
      <ListeningContent />
    </Suspense>
  );
}

async function ListeningContent() {
  await connection();
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="p-8 text-center font-bold">
        Пожалуйста, войдите в систему.
      </div>
    );
  }

  const progress = await prisma.userProgress.findUnique({
    where: { userId: session.user.id },
    select: {
      questionNumber1: true,
      questionNumber2: true,
      questionNumber3: true,
      questionNumber4: true,
      questionNumber5: true,
      questionNumber6: true,
      questionNumber7: true,
      questionNumber8: true,
      questionNumber9: true,
      questionNumber10: true,
      questionNumber11: true,
      questionNumber12: true,
      questionNumber13: true,
      questionNumber14: true,
      questionNumber15: true,
      questionNumber16: true,
      questionNumber17: true,
      questionNumber18: true,
      questionNumber19: true,
      questionNumber20: true,
    },
  });

  const lastNum1 = progress?.questionNumber1 ?? 0;
  const lastNum2 = progress?.questionNumber2 ?? 0;
  const lastNum3 = progress?.questionNumber3 ?? 0;
  const lastNum4 = progress?.questionNumber4 ?? 0;
  const lastNum5 = progress?.questionNumber5 ?? 0;
  const lastNum6 = progress?.questionNumber6 ?? 0;
  const lastNum7 = progress?.questionNumber7 ?? 0;
  const lastNum8 = progress?.questionNumber8 ?? 0;
  const lastNum9 = progress?.questionNumber9 ?? 0;
  const lastNum10 = progress?.questionNumber10 ?? 0;
  const lastNum11 = progress?.questionNumber11 ?? 0;
  const lastNum12 = progress?.questionNumber12 ?? 0;
  const lastNum13 = progress?.questionNumber13 ?? 0;
  const lastNum14 = progress?.questionNumber14 ?? 0;
  const lastNum15 = progress?.questionNumber15 ?? 0;
  const lastNum16 = progress?.questionNumber16 ?? 0;
  const lastNum17 = progress?.questionNumber17 ?? 0;
  const lastNum18 = progress?.questionNumber18 ?? 0;
  const lastNum19 = progress?.questionNumber19 ?? 0;
  const lastNum20 = progress?.questionNumber20 ?? 0;

  const [
    q1Tasks,
    q2Tasks,
    q3Tasks,
    q4Tasks,
    q5Tasks,
    q6Tasks,
    q7Tasks,
    q8Tasks,
    q9Tasks,
    q10Tasks,
    q11Tasks,
    q12Tasks,
    q13Tasks,
    // q14Tasks,
    // q15Tasks,
    // q16Tasks,
    // q17Tasks,
    // q18Tasks,
    // q19Tasks,
    // q20Tasks,
    totalListenings,
    completedCount,
  ] = await Promise.all([
    // Получаем строго 2 непройденных задания с questionNumber: 1
    prisma.listening.findMany({
      where: {
        questionNumber: 1,
        number: { gt: lastNum1 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    // Получаем строго 1 непройденное задание с questionNumber: 2
    prisma.listening.findMany({
      where: {
        questionNumber: 2,
        number: { gt: lastNum2 },
      },
      orderBy: { number: "asc" },
      take: 1,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 3,
        number: { gt: lastNum3 },
      },
      orderBy: { number: "asc" },
      take: 5,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 4,
        number: { gt: lastNum4 },
      },
      orderBy: { number: "asc" },
      take: 4,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 5,
        number: { gt: lastNum5 },
      },
      orderBy: { number: "asc" },
      take: 4,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 6,
        number: { gt: lastNum6 },
      },
      orderBy: { number: "asc" },
      take: 4,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 7,
        number: { gt: lastNum7 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 8,
        number: { gt: lastNum8 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 9,
        number: { gt: lastNum9 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 10,
        number: { gt: lastNum10 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 11,
        number: { gt: lastNum11 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 12,
        number: { gt: lastNum12 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.findMany({
      where: {
        questionNumber: 13,
        number: { gt: lastNum13 },
      },
      orderBy: { number: "asc" },
      take: 2,
    }),
    prisma.listening.count({
      where: {
        questionNumber: { in: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
      },
    }),
    prisma.listening.count({
      where: {
        OR: [
          { questionNumber: 1, number: { lte: lastNum1 } },
          { questionNumber: 2, number: { lte: lastNum2 } },
          { questionNumber: 3, number: { lte: lastNum3 } },
          { questionNumber: 4, number: { lte: lastNum4 } },
          { questionNumber: 5, number: { lte: lastNum5 } },
          { questionNumber: 6, number: { lte: lastNum6 } },
          { questionNumber: 7, number: { lte: lastNum7 } },
          { questionNumber: 8, number: { lte: lastNum8 } },
          { questionNumber: 9, number: { lte: lastNum9 } },
          { questionNumber: 10, number: { lte: lastNum10 } },
          { questionNumber: 11, number: { lte: lastNum11 } },
          { questionNumber: 12, number: { lte: lastNum12 } },
          { questionNumber: 13, number: { lte: lastNum13 } },
        ],
      },
    }),
  ]);

  const nextListeningTasks = [
    ...q1Tasks,
    ...q2Tasks,
    ...q3Tasks,
    ...q4Tasks,
    ...q5Tasks,
    ...q6Tasks,
    ...q7Tasks,
    ...q8Tasks,
    ...q9Tasks,
    ...q10Tasks,
    ...q11Tasks,
    ...q12Tasks,
    ...q13Tasks,
  ];

  return (
    <ListeningClientView
      initialData={nextListeningTasks}
      completedCount={completedCount}
      totalCount={totalListenings}
    />
  );
}
