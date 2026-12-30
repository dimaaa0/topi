import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "./Intro";

const C = { lav: "#7B73D1", coral: "#FF8A80", ink: "#2E2A4F", bg: "#F4F5FB", green: "#2FB57E" };
const START = 30 * 5; // аудио стартует через 5 сек
const THINK = 5 * 30; // время на ответ
const REVEAL = 2 * 30; // показ правильного ответа
const TAIL = 2 * 30; // пауза после повтора
const TICK_VOLUME = 0.25; // щелчок отсчёта
const SPEED = 0.95; // скорость диалога


export type ListeningProps = {
  id: string; audio: string; requirement: string; options: string[];
  answer: number | null; // 0–3, или null — не показывать ответ
  audioFrames: number;
  image?: string; // путь в public/, например images/listening-34.png
  transcript?: string; // текст аудио, реплики через \n
};

// Длина ролика берётся из самого mp3
export const listeningMeta: CalculateMetadataFunction<ListeningProps> = async ({ props }) => {
  const seconds = await new Promise<number>((resolve, reject) => {
    const a = new window.Audio();
    a.onloadedmetadata = () => resolve(a.duration);
    a.onerror = () => reject(new Error(`Не найден файл public/${props.audio}`));
    a.src = staticFile(props.audio);
  });
  const audioFrames = Math.ceil((seconds * 30) / SPEED);
  return {
    durationInFrames:
      START + audioFrames + THINK + (props.answer === null ? 0 : REVEAL) +
      (props.transcript ? audioFrames + TAIL : 0),
    props: { ...props, audioFrames },
  };
};

// Чем длиннее текст, тем мельче шрифт
const size = (text: string, big: number) => (text.length > 45 ? big * 0.75 : text.length > 26 ? big * 0.87 : big);

// По щелчку на каждую секунду отсчёта
const Ticks: React.FC<{ from: number; frames: number }> = ({ from, frames }) => (
  <>
    {Array.from({ length: frames / 30 }, (_, i) => (
      <Sequence key={i} from={from + i * 30} layout="none">
        <Audio src={staticFile("audio/pop.wav")} volume={TICK_VOLUME} />
      </Sequence>
    ))}
  </>
);

export const Listening: React.FC<ListeningProps> = ({ audio, requirement, options, answer, audioFrames, image, transcript }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const end = START + audioFrames;
  const reveal = answer !== null && f >= end + THINK;
  const replayAt = end + THINK + (answer === null ? 0 : REVEAL);
  const replay = Boolean(transcript) && f >= replayAt;
  const playing = (f >= START && f < end) || (replay && f < replayAt + audioFrames);
  const from = replay ? replayAt : START;
  const progress = interpolate(f, [from, from + audioFrames], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pop = (delay: number) => spring({ frame: f - delay, fps, config: { damping: 13, stiffness: 160 } });
  const left = Math.ceil((end + THINK - f) / 30);

  const hasImage = Boolean(image);
  const isNumericOptions = options.length > 0 && options.every((opt) => /^[1-4]$/.test(String(opt).trim()));
  const imageMaxHeight = replay ? (isNumericOptions ? 400 : 320) : (isNumericOptions ? 680 : 420);
  const barHeight = hasImage ? 76 : 120;
  const gap = hasImage ? 26 : 40;

  return (
    <AbsoluteFill style={{ fontFamily: "Nunito, 'Noto Sans KR'", fontWeight: 800, color: C.ink, wordBreak: "keep-all" }}>
      <Backdrop base={C.bg} dot="rgba(140,130,217,.25)" glyph="rgba(140,130,217,.12)" />
      <Sequence from={START} layout="none"><Audio src={staticFile(audio)} playbackRate={SPEED} /></Sequence>
      <Sequence from={0} layout="none"><Audio src={staticFile("audio/whoosh.wav")} volume={0.5} /></Sequence>
      <Ticks from={0} frames={START} />
      <Ticks from={end} frames={THINK} />
      {transcript && <Sequence from={replayAt} layout="none"><Audio src={staticFile(audio)} playbackRate={SPEED} /></Sequence>}
      {answer !== null && <Sequence from={end + THINK} layout="none"><Audio src={staticFile("audio/sparkle.wav")} volume={0.7} /></Sequence>}

      <AbsoluteFill style={{ padding: hasImage ? "120px 70px 230px" : "130px 70px 260px", justifyContent: "center", gap }}>
        <div style={{ alignSelf: "center", background: C.lav, color: "white", borderRadius: 50, padding: "14px 44px", fontSize: 44 }}>TOPIK · 듣기</div>
        <div style={{ textAlign: "center", fontSize: size(requirement, hasImage ? 54 : 60), lineHeight: 1.35, transform: `scale(${pop(0)})` }}>{replay ? "Послушайте ещё раз" : requirement}</div>

        <div style={{ background: "white", borderRadius: hasImage ? 40 : 48, padding: hasImage ? "24px 44px" : "36px 50px", boxShadow: "0 20px 50px rgba(46,42,79,.12)" }}>
          <div style={{ height: barHeight, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {Array.from({ length: 28 }, (_, i) => (
              <div key={i} style={{ width: 16, borderRadius: 8, background: i / 28 < progress / 100 ? C.coral : "#D9D6F3", height: playing ? 24 + Math.abs(Math.sin(f / 4 + i * 1.7)) * (barHeight - 28) : 24 }} />
            ))}
          </div>
          <div style={{ marginTop: hasImage ? 18 : 24, height: 14, borderRadius: 7, background: "#ECEAFA" }}>
            <div style={{ width: `${progress}%`, height: "100%", borderRadius: 7, background: C.coral }} />
          </div>
        </div>

        {image && (
          <div style={{ alignSelf: "center", maxWidth: "100%", background: "white", borderRadius: 40, padding: 20, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 20px 50px rgba(46,42,79,.12)", transform: `scale(${pop(4)})` }}>
            <Img src={staticFile(image)} style={{ maxWidth: "100%", maxHeight: imageMaxHeight, width: "auto", height: "auto", objectFit: "contain", borderRadius: 24, display: "block" }} />
          </div>
        )}

        {replay && (
          <div style={{ background: "white", borderRadius: hasImage ? 40 : 48, padding: hasImage ? "28px 44px" : "44px 50px", textAlign: "center", whiteSpace: "pre-line", boxShadow: "0 20px 50px rgba(46,42,79,.12)", transform: `scale(${pop(replayAt)})` }}>
            <div style={{ fontSize: size(transcript!, hasImage ? 52 : 62), lineHeight: 1.4 }}>{transcript}</div>
          </div>
        )}

        {isNumericOptions ? (
          replay && answer !== null ? (
            <div style={{ alignSelf: "center", display: "flex", alignItems: "center", gap: 24, padding: "20px 48px", borderRadius: 40, background: C.green, color: "white", boxShadow: "0 14px 34px rgba(46,42,79,.12)", transform: `scale(${pop(replayAt)})` }}>
              <span style={{ fontSize: 40 }}>Ответ</span>
              <span style={{ fontSize: 58 }}>{options[answer]}</span>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${options.length}, 1fr)`, gap: 20 }}>
              {options.map((text, i) => {
                const right = reveal && i === answer;
                return (
                  <div key={i} style={{ height: 118, borderRadius: 36, background: right ? C.green : "white", color: right ? "white" : C.ink, opacity: reveal && !right ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 58, boxShadow: "0 14px 34px rgba(46,42,79,.12)", transform: `scale(${pop(8 + i * 3) * (right ? 1.05 : 1)})` }}>
                    {text}
                  </div>
                );
              })}
            </div>
          )
        ) : (
          options.map((text, i) => {
            if (replay && answer !== null && i !== answer) return null; // на повторе остаётся только ответ
            const right = reveal && i === answer;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: hasImage ? 26 : 34, padding: hasImage ? "20px 32px" : "32px 40px", borderRadius: hasImage ? 34 : 40, background: right ? C.green : "white", color: right ? "white" : C.ink, opacity: reveal && !right ? 0.45 : 1, boxShadow: "0 14px 34px rgba(46,42,79,.12)", transform: `translateX(${(1 - pop(8 + i * 4)) * 1100}px)` }}>
                <div style={{ flex: hasImage ? "0 0 64px" : "0 0 76px", height: hasImage ? 64 : 76, borderRadius: 38, background: C.lav, color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: hasImage ? 38 : 44 }}>{i + 1}</div>
                <div style={{ fontSize: size(text, hasImage ? 44 : 50), lineHeight: 1.3 }}>{text}</div>
              </div>
            );
          })
        )}

        <div style={{ height: replay ? 0 : (hasImage ? 105 : 130), textAlign: "center", fontSize: hasImage ? 88 : 100, lineHeight: hasImage ? "105px" : "130px", color: C.coral }}>
          {f < START ? Math.ceil((START - f) / 30) : f >= end && f < end + THINK ? left : ""}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};