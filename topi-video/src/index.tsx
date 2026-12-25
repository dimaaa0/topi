import React from "react";
import { Composition, registerRoot } from "remotion";
import { Intro, Outro, introTiming, outroTiming } from "./Intro";

// Новая фраза = новая строка здесь
const HOOKS = [
  { id: "last-phrase", top: "90% валятся", accent: "на последней фразе" },
  { id: "level-3", top: "Проверка: потянешь", accent: "3 гып на слух?" },
  { id: "heard-all", top: "Всё услышал,", accent: "а ответ мимо?" },
  { id: "first-try", top: "Поймёшь диалог", accent: "с первого раза?" },
];

import { Listening, listeningMeta } from "./Listening";
import TASKS from "./tasks.json";
import { Full, fullMeta } from "./Full";

registerRoot(() => (
  <>
    {HOOKS.map(({ id, ...text }) => (
      <Composition
        key={id}
        id={id}
        component={Intro}
        durationInFrames={introTiming(id).duration}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ id, ...text }}
      />
    ))}
    {TASKS.map((task) => (
      <Composition
        key={task.id}
        id={task.id}
        component={Listening}
        calculateMetadata={listeningMeta}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ ...task, audioFrames: 0 }}
      />
    ))}
    <Composition
      id="Listening"
      component={Listening}
      calculateMetadata={listeningMeta}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ ...TASKS[0], audioFrames: 0 }}
    />
    <Composition
      id="Full"
      component={Full}
      calculateMetadata={fullMeta}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={300}
      defaultProps={{
        id: "demo",
        audio: "tasks/task-1.mp3",
        requirement: "",
        options: [],
        answer: null,
        audioFrames: 0,
        intro: { id: "level-3", top: "Потянешь 3급", accent: "на слух?" },
      }}
    />
  </>
));
