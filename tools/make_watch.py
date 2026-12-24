"""يولّد صفحة مشاهدة لكل فيديو في tools/watch-videos.json.
لإضافة فيديو جديد: ضع ملفي mp4 وjpg في assets/motion، وأضف سطرًا في JSON، ثم شغّل:
    python3 tools/make_watch.py
"""
import json, html, subprocess, pathlib, urllib.parse
ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://tawf33q.github.io/design-store/"
WA = "218922925816"
def dims(p):
    out = subprocess.check_output(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=width,height","-of","csv=p=0",str(p)]).decode().strip().split(",")
    return int(out[0]), int(out[1])
def img_dims(p):
    from PIL import Image
    return Image.open(p).size
TPL = open(ROOT/"tools"/"watch-template.html", encoding="utf-8").read()
for v in json.load(open(ROOT/"tools"/"watch-videos.json", encoding="utf-8")):
    mp4 = ROOT/"assets"/"motion"/f"{v['file']}.mp4"; jpg = ROOT/"assets"/"motion"/f"{v['file']}.jpg"
    hls = (ROOT/"assets"/"motion"/v["file"]/"master.m3u8").exists()  # من tools/make_hls.sh
    w, h = dims(mp4); pw, ph = img_dims(jpg)
    e = {k: html.escape(str(x), quote=True) for k, x in v.items()}
    wa = urllib.parse.quote(f"مرحبًا DesignStore، شاهدت فيديو «{v['title']}» على موقعك، وأود عمل فيديو مشابه.")
    page = TPL
    for k, x in {"TITLE": e["title"], "TITLE_EN": e["title_en"], "KIND": e["kind"], "KIND_EN": e["kind_en"], "DESC": e["desc"],
                 "SLUG": e["slug"], "FILE": e["file"], "W": w, "H": h, "PW": pw, "PH": ph, "BASE": BASE,
                 "HLS": f' data-hls="../assets/motion/{e["file"]}/master.m3u8"' if hls else "", "PRELOAD": "none" if hls else "metadata",
                 "CSS": 3 if hls else 2, "PLAYER": '\n  <script src="../motion-player.js?v=2026-12-24a"></script>' if hls else "",
                 "ORIENT": "wide" if w > h else "tall", "WA": f"https://wa.me/{WA}?text={wa}"}.items():
        page = page.replace("{{" + k + "}}", str(x))
    (ROOT/"watch"/f"{v['slug']}.html").write_text(page, encoding="utf-8")
    print("watch/" + v["slug"] + ".html", w, h)
