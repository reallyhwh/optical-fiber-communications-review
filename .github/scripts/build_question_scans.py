"""Prepare static scans for all assigned questions before GitHub Pages deployment."""
import json
import shutil
import struct
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "04_HTML复习网站"
DATA = SITE / "assets/data/teacher-questions"
IMAGES = SITE / "assets/images/teacher-questions"
SCANS = SITE / "assets/scans"
ORIGINAL = ROOT / "03_原始资料/02_指定题目扫描"
IMAGES.mkdir(parents=True, exist_ok=True)
SCANS.mkdir(parents=True, exist_ok=True)

def verify_png(path):
    with path.open("rb") as f:
        header = f.read(24)
    assert header[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG: {path}"
    width, height = struct.unpack(">II", header[16:24])
    assert width > 0 and height > 0 and path.stat().st_size > 100, f"Empty scan: {path}"

questions = json.loads((DATA / "index.json").read_text(encoding="utf-8"))["questions"]
assert len(questions) == 36, "Unexpected assigned-question count"
for name in ("2-1-question-complete.png", "2-1-answer-original.png"):
    verify_png(IMAGES / name)

for kind, plural, key in (("question", "questions", "questionSource"),
                          ("answer", "answers", "answerSource")):
    filename = f"teacher-assigned-{plural}-excerpts.pdf"
    pdf = ORIGINAL / filename
    assert pdf.is_file(), f"Missing scan PDF: {pdf}"
    shutil.copyfile(pdf, SCANS / filename)
    pages = [int(q[key]["pdfPage"]) for q in questions.values()]
    assert sorted(pages) == list(range(1, 37)), f"Unexpected {kind} page mapping"
    for qid, q in questions.items():
        page = int(q[key]["pdfPage"])
        output = IMAGES / f"{qid}-{kind}"
        subprocess.run(["pdftoppm", "-f", str(page), "-l", str(page),
                        "-scale-to", "2200", "-png", "-singlefile",
                        str(pdf), str(output)], check=True)
        verify_png(output.with_suffix(".png"))
        print(f"{qid} {kind}: PDF page {page} -> {output.name}.png")
print("Verified 74 scan images (37 original questions + 37 reference answers).")
