# موشن جرافيك: أهم 10 اختصارات في ويندوز

- `index.html`: الأنيميشن نفسه. افتحه في المتصفح للمعاينة (Play/Pause + شريط تقديم).
- `out/windows-shortcuts.mp4`: الفيديو النهائي (1920x1080، 30fps، 69 ثانية، مع صوت كيبورد).

## إعادة الرندر
```bash
node scripts/render.cjs 30      # الصورة -> out/video_silent.mp4
python3 scripts/sound.py        # الصوت  -> out/sound.wav
ffmpeg -y -i out/video_silent.mp4 -i out/sound.wav -c:v copy -c:a aac -b:a 160k -shortest out/windows-shortcuts.mp4
node scripts/stills.cjs out/stills 8.2 13.6   # لقطات ثابتة لأي ثانية
```
النصوص والألوان في مصفوفة `SHORT` داخل `index.html`. التوقيت في `INTRO / SD / OUTRO`.

## التعليق الصوتي (v2)
- الصوت: ElevenLabs، صوت "Ali – Deep & Clear Arabic Narration" (فصحى)، موديل eleven_v4.
- `vo/raw/`: كل التسجيلات (نسختين لكل جملة). `vo/vo_XX.wav`: النسخ المختارة بعد القص والتطبيع.
- `vo/vo.js`: مدد الجمل؛ مدة كل مشهد تتبع طول جملته تلقائيًا.
- لتبديل نسخة: انسخها مكان `vo/vo_XX.wav` (48kHz mono)، حدّث `vo/vo.js`، ثم أعد الرندر.
