"""يكتب master.m3u8 من الجودات الموجودة في المجلد، بمعدلات مقاسة من المقاطع نفسها."""
import pathlib, re, subprocess, sys
out = pathlib.Path(sys.argv[1])
lines = ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-INDEPENDENT-SEGMENTS"]
for d in sorted((p for p in out.iterdir() if (p/"index.m3u8").exists()), key=lambda p: int(p.name)):  # الأخف أولًا: منه يبدأ Safari
    segs = re.findall(r"#EXTINF:([\d.]+),\s*\n(\S+)", (d/"index.m3u8").read_text())
    rates = [((d/f).stat().st_size * 8, float(t)) for t, f in segs]
    peak = max(b / t for b, t in rates if t > 1); avg = sum(b for b, _ in rates) / sum(t for _, t in rates)
    w, h = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(d/"init.mp4")]).decode().strip().strip(",").split(",")[:2])
    init = (d/"init.mp4").read_bytes(); i = init.index(b"avcC") + 5  # profile, constraints, level
    codec = init[i:i + 3].hex()
    lines += [f'#EXT-X-STREAM-INF:BANDWIDTH={int(peak)},AVERAGE-BANDWIDTH={int(avg)},RESOLUTION={w}x{h},FRAME-RATE=30.000,CODECS="avc1.{codec},mp4a.40.2"', f"{d.name}/index.m3u8"]
(out/"master.m3u8").write_text("\n".join(lines) + "\n")
print("\n".join(lines))
