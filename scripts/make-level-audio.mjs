import textToSpeech from "@google-cloud/text-to-speech";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const AUDIO_DIR = "topi-video/public/audio";
const VOICE_JSON = "topi-video/src/voice.json";
const VOICE_NAME = process.env.TTS_VOICE ?? "ru-RU-Chirp3-HD-Leda";
const SAMPLE_RATE = 44100;
const SPEAKING_RATE = Number(process.env.TTS_RATE ?? 1.25);
const MAX_GAP_SEC = 0.18;

const LINES = {
  "last-phrase": '<speak>Девяносто процентов валятся <break time="120ms"/>на последней фразе!</speak>',
  "heard-all": '<speak>Всё услышал, <break time="120ms"/>а ответ мимо?</speak>',
  "first-try": '<speak>Поймёшь диалог <break time="120ms"/>с первого раза?</speak>',
  "trap-word": '<speak>Одно слово <break time="120ms"/>меняет весь ответ!</speak>',
  "no-subtitles": '<speak>Без субтитров! <break time="120ms"/>Угадаешь ответ?</speak>',
  "dont-rush": '<speak>Не спеши! <break time="120ms"/>Тут есть ловушка!</speak>',
  "korea-speed": '<speak>Как в Корее — <break time="120ms"/>вытянешь диалог?</speak>',
  "only-topik": '<speak>Только десять процентов берут это <break time="100ms"/>с первого раза!</speak>',
  "real-level": '<speak>Экспресс-тест! <break time="120ms"/>Проверь свой слух!</speak>',
  "level-3": '<speak>Проверка, потянешь <break time="120ms"/>третий <phoneme alphabet="ipa" ph="ɡɨp">гып</phoneme> на слух?</speak>',
  "level-4": '<speak>Проверка, потянешь <break time="120ms"/>четвёртый <phoneme alphabet="ipa" ph="ɡɨp">гып</phoneme> на слух?</speak>',
  "level-5": '<speak>Проверка, потянешь <break time="120ms"/>пятый <phoneme alphabet="ipa" ph="ɡɨp">гып</phoneme> на слух?</speak>',
  "level-6": '<speak>Проверка, потянешь <break time="120ms"/>шестой <phoneme alphabet="ipa" ph="ɡɨp">гып</phoneme> на слух?</speak>',
  "outro-sub": "<speak>Топи! Подготовка к Топик два, шаг за шагом.</speak>",
  "outro-cta": "<speak>Какой ответ? Пиши в комментариях!</speak>",
};

function parseWav(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("Expected RIFF/WAVE response from TTS");
  }
  let offset = 12;
  let sampleRate = SAMPLE_RATE;
  let dataStart = -1;
  let dataLength = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === "fmt ") {
      const channels = buf.readUInt16LE(offset + 10);
      const bitsPerSample = buf.readUInt16LE(offset + 22);
      sampleRate = buf.readUInt32LE(offset + 12);
      if (channels !== 1 || bitsPerSample !== 16) {
        throw new Error(`Unsupported WAV format: ${channels}ch ${bitsPerSample}-bit`);
      }
    } else if (chunkId === "data") {
      dataStart = offset + 8;
      dataLength = Math.min(chunkSize, buf.length - dataStart);
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (dataStart < 0 || dataLength <= 0) {
    throw new Error("WAV data chunk not found");
  }

  const sampleCount = Math.floor(dataLength / 2);
  const samples = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    samples[i] = buf.readInt16LE(dataStart + i * 2) / 32768;
  }
  return { samples, sampleRate };
}

function encodeWav(samples, sampleRate) {
  const dataSize = samples.length * 2;
  const out = Buffer.alloc(44 + dataSize);
  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(36 + dataSize, 4);
  out.write("WAVE", 8, "ascii");
  out.write("fmt ", 12, "ascii");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36, "ascii");
  out.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return out;
}

function compressLongSilences(samples, sampleRate, maxSec = MAX_GAP_SEC) {
  const step = Math.floor(sampleRate / 100); // 10 ms windows
  const maxQuietWindows = Math.round(maxSec * 100);
  const keep = [];
  let quietRun = 0;

  for (let j = 0; j < samples.length; j += step) {
    const end = Math.min(samples.length, j + step);
    let winPeak = 0;
    for (let k = j; k < end; k++) {
      const a = Math.abs(samples[k]);
      if (a > winPeak) winPeak = a;
    }
    if (winPeak < 0.03) {
      quietRun += 1;
      if (quietRun > maxQuietWindows) continue;
    } else {
      quietRun = 0;
    }
    keep.push([j, end]);
  }

  let total = 0;
  for (const [s, e] of keep) total += e - s;
  const out = new Float32Array(total);
  let pos = 0;
  for (const [s, e] of keep) {
    out.set(samples.subarray(s, e), pos);
    pos += e - s;
  }
  return out;
}

function processAndMeasure(samples, sampleRate) {
  let first = -1;
  let last = -1;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) > 0.01) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1) throw new Error("Synthesized audio is silent");

  const leadPad = Math.round(sampleRate * (300 / 44100));
  const tailPad = Math.round(sampleRate * (1200 / 44100));
  const start = Math.max(0, first - leadPad);
  const end = Math.min(samples.length, last + tailPad + 1);
  let trimmed = samples.slice(start, end);

  let peak = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const a = Math.abs(trimmed[i]);
    if (a > peak) peak = a;
  }
  const scale = 0.89 / peak;
  for (let i = 0; i < trimmed.length; i++) {
    trimmed[i] *= scale;
  }

  // Chirp3-HD adds long pauses around punctuation and <break>; keep pacing snappy
  trimmed = compressLongSilences(trimmed, sampleRate, MAX_GAP_SEC);

  // Начало второй части = конец самой длинной паузы в середине фразы
  const step = Math.floor(sampleRate / 100);
  const quiet = [];
  for (let j = 0; j < trimmed.length; j += step) {
    let winPeak = 0;
    const limit = Math.min(trimmed.length, j + step);
    for (let k = j; k < limit; k++) {
      const a = Math.abs(trimmed[k]);
      if (a > winPeak) winPeak = a;
    }
    quiet.push(winPeak < 0.04);
  }

  let bestRun = 0;
  let bestEnd = Math.floor(quiet.length / 2);
  let run = 0;
  for (let j = 0; j < quiet.length; j++) {
    if (quiet[j] && j > 0.2 * quiet.length && j < 0.8 * quiet.length) {
      run += 1;
    } else {
      run = 0;
    }
    if (run > bestRun) {
      bestRun = run;
      bestEnd = j + 1;
    }
  }

  return {
    trimmed,
    timing: {
      len: Math.ceil((trimmed.length / sampleRate) * 30),
      split: Math.floor(bestEnd * 0.3),
      pause: bestRun / 100,
    },
  };
}

if (!process.env.GOOGLE_CLIENT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
  throw new Error("Missing GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY. Run with: node --env-file=.env scripts/make-level-audio.mjs");
}

const filter = process.argv.slice(2);
const entries = filter.length
  ? filter.map((id) => {
      if (!LINES[id]) throw new Error(`Unknown audio id: ${id}`);
      return [id, LINES[id]];
    })
  : Object.entries(LINES);

const ttsClient = new textToSpeech.TextToSpeechClient({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  },
});

await mkdir(AUDIO_DIR, { recursive: true });
const voiceData = JSON.parse(await readFile(VOICE_JSON, "utf8"));

for (const [id, ssml] of entries) {
  const [response] = await ttsClient.synthesizeSpeech({
    input: { ssml },
    voice: { languageCode: "ru-RU", name: VOICE_NAME },
    audioConfig: {
      audioEncoding: "LINEAR16",
      sampleRateHertz: SAMPLE_RATE,
      speakingRate: SPEAKING_RATE,
    },
  });

  if (!response.audioContent) {
    throw new Error(`No audio returned for ${id}`);
  }

  const rawBuf = Buffer.from(response.audioContent);
  const { samples, sampleRate } = parseWav(rawBuf);
  const { trimmed, timing } = processAndMeasure(samples, sampleRate);
  const outPath = path.join(AUDIO_DIR, `${id}.wav`);
  await writeFile(outPath, encodeWav(trimmed, sampleRate));
  voiceData[id] = timing;
  console.log(`${id}: ${(trimmed.length / sampleRate).toFixed(2)}s, ${JSON.stringify(timing)}`);
}

await writeFile(VOICE_JSON, JSON.stringify(voiceData, null, 1) + "\n", "utf8");
console.log(`Updated ${VOICE_JSON} using voice ${VOICE_NAME} at rate ${SPEAKING_RATE}`);
