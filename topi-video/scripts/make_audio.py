# Озвучка (Supertonic 3) и эффекты (синтез). Запуск из папки topi-video:
#   pip install "sherpa-onnx==2.0.4" soundfile numpy
#   python scripts/make_audio.py <папка sherpa-onnx-supertonic-3-tts-int8-2026-05-11>
import sys, json, numpy as np, soundfile as sf, sherpa_onnx as so
d = sys.argv[1]
VOICE = 3  # 0-4 выше (женские), 5-9 ниже (мужские)
SPEED = 1.15  # чуть бодрее для Reels/Shorts (было 1.05)
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(
    f"{d}/duration_predictor.int8.onnx", f"{d}/text_encoder.int8.onnx", f"{d}/vector_estimator.int8.onnx",
    f"{d}/vocoder.int8.onnx", f"{d}/tts.json", f"{d}/unicode_indexer.bin", f"{d}/voice.bin"))))
LINES = {
  "last-phrase": "Девяносто процентов валятся... на последней фразе!",
  "heard-all": "Всё услышал... а ответ мимо?",
  "first-try": "Поймёшь диалог... с первого раза?",
  "trap-word": "Одно слово... меняет весь ответ!",
  "no-subtitles": "Без субтитров!... Угадаешь ответ?",
  "dont-rush": "Не спеши!... Тут есть ловушка!",
  "korea-speed": "Как в Корее... вытянешь диалог?",
  "only-topik": "Только десять процентов берут это... с первого раза!",
  "real-level": "Экспресс-тест!... Проверь свой слух!",
  "level-3": "Проверка, потянешь... третий гып на слух?",
  "level-4": "Проверка, потянешь... четвёртый гып на слух?",
  "level-5": "Проверка, потянешь... пятый гып на слух?",
  "level-6": "Проверка, потянешь... шестой гып на слух?",
  "outro-sub": "Топи! Подготовка к топик два, шаг за шагом.",
  "outro-cta": "Какой ответ? Пиши в комментариях!",
}
dur = {}
for k, text in LINES.items():
    g = so.GenerationConfig(); g.sid = VOICE; g.num_steps = 16; g.speed = SPEED; g.extra = {"lang": "ru"}
    a = tts.generate(text, g)
    x = np.array(a.samples); r = a.sample_rate
    i = np.where(np.abs(x) > 0.01)[0]
    x = x[max(i[0]-400, 0):i[-1]+1600]
    x *= 0.89 / np.abs(x).max()
    sf.write(f"public/audio/{k}.wav", x, r)
    # начало второй части = конец самой длинной паузы в середине фразы
    h = r // 100
    quiet = [np.abs(x[j:j+h]).max() < 0.04 for j in range(0, len(x), h)]
    best, run = (0, len(quiet)//2), 0
    for j, q in enumerate(quiet):
        run = run + 1 if q and 0.2*len(quiet) < j < 0.8*len(quiet) else 0
        if run > best[0]: best = (run, j + 1)
    dur[k] = {"len": int(np.ceil(len(x)/r*30)), "split": int(best[1]*0.3), "pause": best[0]/100}
with open("src/voice.json", "w", encoding="utf-8") as f:
    json.dump(dur, f, indent=1)

R = 44100; rng = np.random.default_rng(1)
t = lambda s: np.arange(int(R*s))/R
def save(n, x, peak): sf.write(f"public/audio/{n}.wav", x/np.abs(x).max()*peak, R)
u = t(.55); noise = rng.standard_normal(len(u))
k = 0.02 + 0.25*np.sin(np.pi*u/.55)**2; y = np.zeros_like(u); p = 0
for i in range(len(u)): p += k[i]*(noise[i]-p); y[i] = p
save("whoosh", y*np.sin(np.pi*u/.55)**2, .5)
u = t(.6); save("impact", np.sin(2*np.pi*(50*u+8*(1-np.exp(-u*14))))*np.exp(-u*7) + .3*rng.standard_normal(len(u))*np.exp(-u*40), .7)
u = t(.14); save("pop", np.sin(2*np.pi*(380*u+2200*u*u))*np.sin(np.pi*u/.14), .45)
y = np.zeros(int(R*.9))
for j, f in enumerate([1319, 1661, 1976, 2637]):
    u = t(.55); s = int(R*.07*j); y[s:s+len(u)] += np.sin(2*np.pi*f*u)*np.exp(-u*8)
save("sparkle", y, .35)
print(dur)