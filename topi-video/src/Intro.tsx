import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import voice from "./voice.json";
import "@fontsource/nunito/cyrillic-800.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/noto-sans-kr/korean-800.css";
 
const C = { lav: "#8C82D9", lavDeep: "#7B73D1", coral: "#FF8A80", peach: "#FFAB91", ink: "#2E2A4F", bg: "#F4F5FB", mint: "#C9FFEB" };
const STAR = "M12 1c.8 5.6 3.4 9.2 11 11-7.6 1.8-10.2 5.4-11 11-.8-5.6-3.4-9.2-11-11C8.6 10.2 11.2 6.6 12 1z";
 
export type IntroProps = { id: string; top: string; accent: string };
 
// Тайминги подстраиваются под озвучку (кадры при 30 fps)
const v = (k: string) => (voice as Record<string, { len: number; split: number }>)[k];
export const introTiming = (id: string) => ({
  pop: Math.max(24, v(id).split + 1), // плашка выскакивает на второй части фразы
  duration: Math.max(105, 3 + v(id).len + 30),
});
export const outroTiming = () => {
  const sub = 16;
  const cta = Math.max(48, sub + v("outro-sub").len + 5);
  return { sub, cta, duration: Math.max(135, cta + v("outro-cta").len + 20) };
};
 
const Sound: React.FC<{ name: string; at: number; volume?: number }> = ({ name, at, volume = 1 }) => (
  <Sequence from={at} layout="none">
    <Audio src={staticFile(`audio/${name}.wav`)} volume={volume} />
  </Sequence>
);
 
const usePop = (delay: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 11, stiffness: 170 } });
};
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
 
// Точки, мягкие пятна и всплывающие слоги
export const Backdrop: React.FC<{ base: string; dot: string; glyph: string }> = ({ base, dot, glyph }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: base }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${dot} 3px, transparent 3.5px)`, backgroundSize: "48px 48px", backgroundPosition: `0 ${-f}px` }} />
      {[C.coral, C.peach, C.mint].map((c, i) => (
        <div key={c} style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", background: c, opacity: 0.35, filter: "blur(110px)", left: -250 + i * 360 + Math.sin(f / 25 + i * 2) * 120, top: [100, 1300, 700][i] + Math.cos(f / 30 + i) * 150 }} />
      ))}
      {[..."한글읽듣쓰말꿈길"].map((ch, i) => (
        <div key={ch} style={{ position: "absolute", left: random(`x${i}`) * 950, top: ((random(`y${i}`) * 2100 - f * (3 + random(`v${i}`) * 5) + 4200) % 2100) - 150, font: `800 ${60 + random(`s${i}`) * 90}px 'Noto Sans KR'`, color: glyph, transform: `rotate(${Math.sin(f / 20 + i) * 20}deg)` }}>{ch}</div>
      ))}
    </AbsoluteFill>
  );
};
 
const Burst: React.FC<{ at: number; y: number }> = ({ at, y }) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > 30) return null;
  const d = interpolate(f, [0, 30], [0, 1], clamp);
  const e = 1 - (1 - d) ** 3;
  return (
    <>
      <div style={{ position: "absolute", left: 540 - 700 * e, top: y - 700 * e, width: 1400 * e, height: 1400 * e, borderRadius: "50%", border: `${30 * (1 - d)}px solid white` }} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r = e * (420 + random(`b${i}`) * 300);
        return (
          <svg key={i} viewBox="0 0 24 24" width={80} height={80} style={{ position: "absolute", left: 500 + Math.cos(a) * r, top: y - 40 + Math.sin(a) * r, opacity: 1 - d, transform: `rotate(${f * 12}deg)` }}>
            <path d={STAR} fill={[C.coral, C.peach, C.mint, "white"][i % 4]} />
          </svg>
        );
      })}
    </>
  );
};
 
// Слова влетают по одному
const Words: React.FC<{ text: string; delay: number }> = ({ text, delay }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 36px" }}>
      {text.split(" ").map((w, i) => {
        const s = spring({ frame: f - delay - i * 5, fps, config: { damping: 10, stiffness: 180 } });
        return <span key={i} style={{ display: "inline-block", opacity: Math.min(1, s * 3), transform: `scale(${3 - 2 * s}) rotate(${(1 - s) * (i % 2 ? 14 : -14)}deg)` }}>{w}</span>;
      })}
    </div>
  );
};
 
export const Intro: React.FC<IntroProps> = ({ id, top, accent }) => {
  const { pop, duration } = introTiming(id);
  const f = useCurrentFrame();
  const b = usePop(pop);
  const shake = interpolate(f, [pop + 2, pop + 18], [28, 0], clamp) * (f >= pop + 2 ? Math.sin(f * 2.6) : 0);
  const flash = interpolate(f, [pop + 1, pop + 3, pop + 10], [0, 0.8, 0], clamp);
  const wipe = interpolate(f, [duration - 17, duration - 1], [1920, 0], clamp); // коралловая шторка в задание
  return (
    <AbsoluteFill style={{ fontFamily: "Nunito", color: "white" }}>
      <Sound name="whoosh" at={0} volume={0.6} />
      <Sound name={id} at={3} />
      <Sound name="impact" at={pop + 1} volume={0.6} />
      <Sound name="sparkle" at={pop + 3} volume={0.5} />
      <Sound name="whoosh" at={duration - 18} volume={0.7} />
      <Backdrop base={C.bg} dot="rgba(140,130,217,.25)" glyph="rgba(140,130,217,.2)" />
      <AbsoluteFill style={{ padding: "0 80px 160px", alignItems: "center", justifyContent: "center", textAlign: "center", fontWeight: 800, transform: `translateX(${shake}px) scale(${1 + f * 0.0007})` }}>
        <div style={{ fontSize: 130, lineHeight: 1.15, color: C.ink, textShadow: "0 12px 0 rgba(140,130,217,.25)" }}><Words text={top} delay={0} /></div>
        <div style={{ marginTop: 70, padding: "40px 50px 56px", borderRadius: 64, background: C.coral, fontSize: 124, lineHeight: 1.15, boxShadow: "inset 0 -18px 0 rgba(0,0,0,.1), 0 40px 70px rgba(46,42,79,.3)", transform: `scale(${b}) rotate(${-3 + Math.sin(f / 8) * 1.2}deg)` }}>{accent}</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 130, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap", background: C.lavDeep, borderRadius: 60, padding: "18px 56px", fontSize: 64, fontWeight: 800 }}>TOPIK 2</div>
      <Burst at={pop + 2} y={1050} />
      <AbsoluteFill style={{ background: "white", opacity: flash }} />
      <AbsoluteFill style={{ background: C.coral, transform: `translateY(${wipe}px)` }} />
    </AbsoluteFill>
  );
};
 
export const Outro: React.FC<{ mascot: boolean }> = ({ mascot }) => {
  const f = useCurrentFrame();
  const logo = usePop(10);
  const t = outroTiming();
  const sub = usePop(t.sub);
  const cta = usePop(t.cta);
  const wipe = interpolate(f, [0, 16], [0, -1920], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: "Nunito", fontWeight: 800, color: C.ink }}>
      <Sound name="whoosh" at={0} volume={0.7} />
      <Sound name="sparkle" at={14} volume={0.6} />
      <Sound name="outro-sub" at={t.sub} />
      <Sound name="pop" at={t.cta} />
      <Sound name="outro-cta" at={t.cta + 2} />
      <Backdrop base={C.bg} dot="rgba(140,130,217,.25)" glyph="rgba(140,130,217,.2)" />
      <AbsoluteFill style={{ padding: "0 80px 160px", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        {mascot && <Img src={staticFile("mascot.png")} style={{ height: 380, transform: `translateY(${Math.sin(f / 10) * 18}px) scale(${logo})` }} />}
        <div style={{ position: "relative", fontSize: 340, lineHeight: 1.1, color: C.lavDeep, transform: `scale(${logo}) rotate(${(1 - logo) * -25}deg)` }}>
          Topi
          <svg viewBox="0 0 24 24" width={120} height={120} style={{ position: "absolute", right: -80, top: 20, transform: `rotate(${f * 3}deg) scale(${1 + Math.sin(f / 6) * 0.2})` }}><path d={STAR} fill={C.coral} /></svg>
        </div>
        <div style={{ fontSize: 68, lineHeight: 1.3, transform: `translateY(${(1 - sub) * 80}px)`, opacity: sub }}>Подготовка к TOPIK II<br />шаг за шагом</div>
        <div style={{ marginTop: 100, padding: "36px 56px 48px", borderRadius: 56, background: C.coral, color: "white", fontSize: 70, lineHeight: 1.25, boxShadow: "inset 0 -14px 0 rgba(0,0,0,.1), 0 30px 60px rgba(46,42,79,.22)", transform: `scale(${cta * (1 + Math.sin(f / 7) * 0.03)})` }}>Какой ответ?<br />Пиши в комментариях</div>
      </AbsoluteFill>
      <Burst at={14} y={760} />
      <AbsoluteFill style={{ background: C.coral, transform: `translateY(${wipe}px)` }} />
    </AbsoluteFill>
  );
};
 