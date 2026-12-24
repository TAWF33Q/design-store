#!/bin/bash
# يصنع من فيديو واحد ثلاث جودات مقسّمة إلى مقاطع قصيرة (HLS) في assets/motion/<الاسم>/
#   bash tools/make_hls.sh tu-repo-guide [ملف المصدر إن كان غير assets/motion/<الاسم>.mp4]
# بعدها: أضف data-hls="assets/motion/<الاسم>/master.m3u8" إلى زر الفيديو في index.html، ثم شغّل tools/make_watch.py
# يلزم أن يكون الفيديو 30 إطارًا في الثانية: مفتاح كل 120 إطارًا = 4 ثوانٍ، متطابق في الجودات الثلاث ليتم الانتقال بلا توقف.
# أول أربعة مقاطع ثانيتان لكل منها، ليبدأ العرض أسرع على النت الضعيف.
set -euo pipefail
cd "$(dirname "$0")/.."
name=$1; src=${2:-assets/motion/$name.mp4}; out=assets/motion/$name
mkdir -p "$out"
IFS=, read -r w h < <(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$src")
encode() { # الجودة  crf  أقصى-معدل  الصوت  المستوى (مع 4 إطارات مرجعية، ليعمل على الهواتف القديمة)
  local q=$1 scale
  if (( w > h )); then scale="-2:$q"; else scale="$q:-2"; fi
  mkdir -p "$out/$q"
  ffmpeg -y -v error -i "$src" -map 0:v:0 -map 0:a:0 -vf "scale=$scale:flags=lanczos" \
    -c:v libx264 -preset slow -tune animation -refs 4 -profile:v high -level "$5" -pix_fmt yuv420p -crf "$2" -maxrate "$3k" -bufsize "$3k" \
    -g 120 -keyint_min 60 -force_key_frames 2,4,6,8 -sc_threshold 0 -flags +cgop -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -c:a aac -b:a "$4k" -ar 48000 -ac 2 \
    -f hls -hls_time 2 -hls_playlist_type vod -hls_flags independent_segments -hls_segment_type fmp4 \
    -hls_fmp4_init_filename init.mp4 -hls_segment_filename "$out/$q/%03d.m4s" "$out/$q/index.m3u8"
}
encode 480 24 600 96 3.0 & a=$!; encode 720 24 1100 128 3.1 & b=$!; encode 1080 26 1800 128 4.0 & c=$!
wait $a; wait $b; wait $c
python3 tools/hls_master.py "$out"
