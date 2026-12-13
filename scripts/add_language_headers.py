"""Translate Markdown language headers with Gemini and attach them to bank questions."""
import json, os, pathlib, re, urllib.request, time

root = pathlib.Path(__file__).resolve().parents[1]
md = (root / "questions/markdown files/Georgian_Language.md").read_text(encoding="utf-8")
questions_path = root / "data/questions.json"
questions = json.loads(questions_path.read_text(encoding="utf-8"))
headers = dict((n.strip(), t.strip()) for n, t in re.findall(r'^\*\*([IVX]+\.\d+\.\d+)\.\*\*\s*(.+)$', md, re.M))
key = os.environ["GEMINI_API_KEY"]
translations = {}
cache_path = root / "tmp/language_header_translations.json"
if cache_path.exists():
    translations = json.loads(cache_path.read_text(encoding="utf-8"))
for start in range(0, len(headers), 10):
    batch = [(number, text) for number, text in list(headers.items())[start:start + 10] if number not in translations]
    if not batch:
        continue
    prompt = "Translate each Georgian header question accurately to English and Persian. Return ONLY JSON array entries preserving id, with keys id,en,fa. Do not translate ids. Data: " + json.dumps([{"id": i, "ka": t} for i, t in batch], ensure_ascii=False)
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json"}}, ensure_ascii=False).encode()
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + key
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=120) as response:
                result = json.loads(response.read())
            break
        except Exception:
            if attempt == 7:
                raise
            time.sleep(4 * (attempt + 1))
    for row in json.loads(result["candidates"][0]["content"]["parts"][0]["text"]):
        translations[row["id"]] = (row["en"].strip(), row["fa"].strip())
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(translations, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Translated {len(translations)}/{len(headers)} headers", flush=True)
for q in questions:
    if q["section"] != "language":
        continue
    number = str(q["number_in_source"])
    if number in headers:
        q["header_question_ka"] = headers[number]
        q["header_question_en"], q["header_question_fa"] = translations[number]
    q["question_ka"] = re.sub(r"\s+([–—-]\s+)", r"\n\1", q["question_ka"])
questions_path.write_text(json.dumps(questions, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Attached headers to {sum('header_question_ka' in q for q in questions)} questions")
