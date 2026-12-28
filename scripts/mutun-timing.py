"""يحسب وقت كل كلمة من متن في تسجيله، ويكتب src/data/mutun/<slug>.json.

لإضافة متن جديد:
  1. اكتب نصه في content/mutun/<slug>.txt: «# عنوان المقطع»، ثم كل بيت في سطر «الصدر | العجز» أو كل فقرة في سطر.
     السطر الذي لم يقرأه القارئ في التسجيل يبدأ بـ «~»، فيبقى في النص بلا توقيت.
  2. شغّل: python scripts/mutun-timing.py <slug> <file.mp3> <model-dir>
  3. راجع الكلمات التي يطبعها (أغلبها خطأ في النص أو كلمة لم ينطقها القارئ).
  4. أضف المتن إلى MUTUN في src/lib/mutun.ts وإلى TEXTS في src/lib/mutun-text.ts.

الطريقة: نموذج تعرّف على الكلام (omnilingual-asr 300M CTC بصيغة ONNX من مشروع sherpa-onnx، رخصة Apache-2.0)
يعطي احتمال كل حرف في كل ‎20 م.ث، ثم تُوازَن حروف المتن بها (Viterbi). المقدمة الصوتية والعناوين غير المقروءة تُتجاوز.
يحتاج ffmpeg وحزم numpy وonnxruntime.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort

RATE = 16000
FPS = 50
LETTERS = set("ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي")
SALAH = "صلىاللهعليهوسلم"
# ما يُكتب بوجهين ويُنطق بأحدهما
ALIKE = {"أ": "اآإء", "إ": "اأ", "آ": "اأ", "ا": "أإآى", "ى": "اي", "ي": "ىئ", "ة": "هت", "ه": "ة", "ئ": "يء", "ؤ": "وء", "ء": "اأئ", "ت": "ة"}
GARBAGE = 0.05  # كلفة الإطار الواحد من كلام ليس في المتن
FLOOR = -12.0


def letters(word: str) -> str:
    return SALAH if "ﷺ" in word else "".join(c for c in word if c in LETTERS)


def read_text(path: Path) -> list[dict]:
    sections: list[dict] = []
    for line in path.read_text(encoding="utf8").splitlines():
        line = line.strip()
        if line.startswith("#"):
            sections.append({"title": line[1:].strip(), "lines": []})
        elif line:
            unread = line.startswith("~")
            sections[-1]["lines"].append({"unread": unread, "parts": [part.split() for part in line.lstrip("~").split("|")]})
    return sections


def decode(mp3: str, tempo: float = 1) -> np.ndarray:
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-map", "0:a", "-af", f"atempo={tempo}", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(out.stdout, "<f4")


def phrases(x: np.ndarray, longest: float) -> list[tuple[float, float]]:
    """يقطع التسجيل عند السكتات. النموذج يسكت عن القراءة المرتلة إن طالت القطعة، فلا تتجاوز longest ثانية."""
    level = 20 * np.log10(np.sqrt(np.convolve(x**2, np.ones(800) / 800, "same")[:: RATE // FPS]) + 1e-6)
    voiced = np.flatnonzero(level > np.percentile(level, 95) - 30)
    spans: list[list[float]] = []
    for f in voiced:
        if spans and f / FPS - spans[-1][1] < 0.2:
            spans[-1][1] = (f + 1) / FPS
        else:
            spans.append([f / FPS, (f + 1) / FPS])
    merged: list[list[float]] = []
    for a, b in spans:
        if b - a < 0.12:
            continue
        if merged and min(merged[-1][1] - merged[-1][0], b - a) < 1 and b - merged[-1][0] < longest:
            merged[-1][1] = b
        else:
            merged.append([a, b])
    out = []
    for a, b in merged:
        while b - a > longest:
            lo, hi = int((a + 2) * FPS), int(min(b - 2, a + longest) * FPS)
            cut = (lo + int(level[lo:hi].argmin())) / FPS
            out.append((a, cut))
            a = cut
        out.append((a, b))
    return out


def letter_scores(mp3: str, model_dir: Path) -> tuple[np.ndarray, list[str]]:
    names = {}
    for row in next(model_dir.rglob("tokens.txt")).read_text(encoding="utf8").splitlines():
        token, i = row.rsplit(" ", 1)
        names[int(i)] = token
    ids = [0, 1] + [i for i, t in names.items() if t in ("", " ")][:1] + [i for i, t in names.items() if t in LETTERS]
    session = ort.InferenceSession(str(next(model_dir.rglob("model.int8.onnx"))))
    x = decode(mp3)
    total = len(x) * FPS // RATE
    spans = phrases(x, 5 if len(sys.argv) < 5 else float(sys.argv[4]))
    runs = []
    # سرعتان: القراءة البطيئة أوضح للنموذج إذا سُرّعت قليلاً
    for tempo in (1.0, 1.3):
        fast = decode(mp3, tempo)
        scores = np.full((total, len(ids)), -9, "f4")
        scores[:, 1] = 0
        for a, b in spans:
            start = max(0, a - 0.25)
            piece = fast[int(start / tempo * RATE) : int((b + 0.25) / tempo * RATE)]
            piece = (piece - piece.mean()) / (piece.std() + 1e-5)
            logits = session.run(None, {"x": piece[None]})[0][0]
            logits = logits - logits.max(1, keepdims=True)
            logp = logits - np.log(np.exp(logits).sum(1, keepdims=True))
            frames = np.arange(int(a * FPS), min(total, int(np.ceil(b * FPS)) + 3))
            at = np.minimum(((frames / FPS - start) / tempo * FPS).round().astype(int), len(logp) - 1)
            scores[frames] = logp[at][:, ids]
        runs.append(np.exp(scores))
    return np.log(np.mean(runs, 0) + 1e-9), [names[i] for i in ids]


def align(sections: list[dict], scores: np.ndarray, tokens: list[str]) -> list[dict]:
    column = {t: i for i, t in enumerate(tokens)}
    blank = np.log(np.exp(scores[:, :3]).sum(1)) - 0.3
    noise = np.maximum(scores[:, 3:].max(1), blank) - GARBAGE

    def emission(c: str) -> np.ndarray:
        options = [scores[:, column[c]]] + [scores[:, column[x]] - 0.7 for x in ALIKE.get(c, "") if x in column]
        return np.maximum(np.max(options, 0), FLOOR)

    kinds: list[str] = []
    owner: list[int | None] = []
    before: list[list[int]] = []

    def add(kind: str, word: int | None, previous: list[int]) -> int:
        kinds.append(kind)
        owner.append(word)
        before.append(previous)
        return len(kinds) - 1

    words: list[dict] = []
    ends: list[int] = []

    def garbage() -> None:
        ends.append(add("*", None, list(ends)))

    def spell(text: str, word: int | None) -> None:
        nonlocal ends
        for c in text:
            gap = add("_", None, list(ends))
            ends = [add(c, word, [gap] + [e for e in ends if kinds[e] != c])]

    for section in sections:
        garbage()
        skipped = list(ends)
        spell("".join(letters(w) for w in section["title"].split()), None)
        ends += skipped  # قد لا يقرأ القارئ العنوان
        for line in section["lines"]:
            if line["unread"]:
                continue
            garbage()
            for part in line["parts"]:
                for w in part:
                    if letters(w):
                        words.append({"text": w})
                        spell(letters(w), len(words) - 1)
    garbage()

    symbols = sorted(set(kinds) - {"*", "_"})
    table = np.stack([emission(c) for c in symbols] + [blank, noise], 1)
    place = {c: i for i, c in enumerate(symbols)} | {"_": len(symbols), "*": len(symbols) + 1}
    which = np.array([place[k] for k in kinds])
    n = len(kinds)
    previous = np.full((n, max(map(len, before))), n)
    for i, p in enumerate(before):
        previous[i, : len(p)] = p

    value = np.full(n + 1, -1e9, "f4")
    value[0] = table[0, which[0]]
    back = np.zeros((len(table), n), np.int8)
    rows = np.arange(n)
    for t in range(1, len(table)):
        options = value[previous]
        j = options.argmax(1)
        moved = options[rows, j]
        stay = value[:n] >= moved
        back[t] = np.where(stay, -1, j)
        value[:n] = np.where(stay, value[:n], moved) + table[t, which]
    state = max(ends, key=lambda i: value[i])
    peaks: dict[int, dict[int, float]] = {}
    for t in range(len(table) - 1, -1, -1):
        w = owner[state]
        if w is not None:
            words[w].setdefault("end", t / FPS + 0.02)
            words[w]["start"] = t / FPS
            peak = peaks.setdefault(w, {})
            peak[state] = max(peak.get(state, FLOOR), float(table[t, which[state]]))
        if back[t, state] >= 0:
            state = previous[state, back[t, state]]
    for w, peak in peaks.items():
        words[w]["score"] = float(np.mean(list(peak.values())))
    return words


def main() -> None:
    slug, mp3, model_dir = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    root = Path(__file__).resolve().parent.parent
    sections = read_text(root / "content/mutun" / f"{slug}.txt")
    words = align(sections, *letter_scores(mp3, model_dir))
    timed = iter(words)
    last = 0.0
    result = []
    for section in sections:
        lines = []
        for line in section["lines"]:
            parts = []
            for part in line["parts"]:
                out: list[list] = []
                lead = ""
                for w in part:
                    if not letters(w):  # شرطة أو فاصل بين آيتين: يُلحق بما قبله
                        if out:
                            out[-1][0] += f" {w}"
                        else:
                            lead += f"{w} "
                        continue
                    if line["unread"]:  # يبدأ وينتهي عند أول السطر التالي، فلا يُضاء
                        out.append([lead + w, -1, -1])
                        lead = ""
                        continue
                    t = next(timed)
                    last = round(max(last, t["start"] - 0.04), 2)
                    out.append([lead + w, last, round(max(last + 0.08, t["end"]), 2)])
                    lead = ""
                    if t["score"] < -2.5:
                        print(f"راجع: {w} عند {last}ث ({t['score']:.1f})")
                parts.append(out)
            lines.append(parts)
        result.append({"title": section["title"], "lines": lines})
    following = round(last + 0.5, 2)
    for word in reversed([w for s in result for line in s["lines"] for part in line for w in part]):
        if word[1] < 0:
            word[1:] = [following, following]
        following = word[1]
    target = root / "src/data/mutun" / f"{slug}.json"
    target.write_text(json.dumps({"sections": result}, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(f"{slug}: {len(words)} كلمة")


if __name__ == "__main__":
    main()
