#!/usr/bin/env python3
"""Offline Persian translator for UI and teaching-content resources."""
from __future__ import annotations

import hashlib
import http.client
import json
import os
import random
import re
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/i18n/pilot.en.json"
OUTPUT = ROOT / "data/i18n/pilot.fa.json"
REPORT = ROOT / "data/i18n/pilot.fa.review.json"
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
ENDPOINT = os.getenv("GEMINI_API_ENDPOINT", "https://generativelanguage.googleapis.com/v1beta")
SCHEMA = {"type":"ARRAY","items":{"type":"OBJECT","properties":{"id":{"type":"STRING"},"translation":{"type":"STRING"}},"required":["id","translation"]}}


def sha(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def main() -> int:
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    old = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else {"metadata":{},"translations":{}}
    report = {"failures":[]}
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key:
        raise SystemExit("Set GEMINI_API_KEY or GOOGLE_API_KEY in the process environment.")
    rows = source["items"]
    pending = [row for row in rows if old.get("metadata",{}).get("model") != MODEL or old.get("metadata",{}).get("prompt_version") != "fa-ui-v1" or old.get("translations",{}).get(row["id"],{}).get("source_hash") != sha(row["text"])]
    print(f"items={len(rows)} pending={len(pending)} model={MODEL}")
    for start in range(0,len(pending),10):
        batch=pending[start:start+10]
        prompt={"task":"Translate app interface labels and teaching content from English into Persian.","rules":["Use grammatical, readable standard modern Persian, not word-for-word translation.","Preserve meaning, facts, names, citations, placeholders, and all numbers; use Latin digits.","Keep Georgian words already embedded in Georgian script and add a concise Persian gloss in parentheses when it helps understanding.","Use a consistent terminology for citizenship (شهروندی), exam (آزمون), section (بخش), pass (قبولی), and practice (تمرین).","For UI labels, be concise and natural. Preserve the same function and tone.","Do not add or remove facts or instructions. Return only the supplied IDs and Persian translations as JSON."],"items":[{"id":x["id"],"kind":x["kind"],"text":x["text"]} for x in batch]}
        body=json.dumps({"contents":[{"parts":[{"text":json.dumps(prompt,ensure_ascii=False)}]}],"generationConfig":{"temperature":0.1,"responseMimeType":"application/json","responseSchema":SCHEMA}},ensure_ascii=False).encode()
        req=urllib.request.Request(f"{ENDPOINT.rstrip('/')}/models/{MODEL}:generateContent",data=body,headers={"Content-Type":"application/json","x-goog-api-key":key},method="POST")
        for attempt in range(6):
            try:
                with urllib.request.urlopen(req,timeout=90) as response: payload=json.loads(response.read())
                outputs=json.loads(payload["candidates"][0]["content"]["parts"][0]["text"]); break
            except (urllib.error.HTTPError,urllib.error.URLError,http.client.HTTPException,TimeoutError,ValueError,KeyError,IndexError) as error:
                if attempt==5:
                    detail=error.read(800).decode("utf-8","replace") if isinstance(error,urllib.error.HTTPError) else ""
                    raise RuntimeError(f"Gemini request failed: {type(error).__name__} {detail}") from error
                time.sleep(min(60,2**attempt)+random.random())
        originals={x["id"]:x for x in batch}
        for item in outputs:
            original=originals.pop(item.get("id"),None); text=item.get("translation","").strip(); issues=[]
            if not text: issues.append("empty translation")
            if original and sorted(re.findall(r"\d+",original["text"]))!=sorted(re.findall(r"\d+",text)): issues.append("numbers or citations need review")
            if original and sorted(re.findall(r"\{[^}]+\}",original["text"]))!=sorted(re.findall(r"\{[^}]+\}",text)): issues.append("placeholder changed")
            old.setdefault("translations",{})[item["id"]]={"translation":text,"source_hash":sha(original["text"]) if original else ""}
            if issues: report["failures"].append({"id":item.get("id"),"issues":issues})
        for missing in originals: report["failures"].append({"id":missing,"issues":["missing response ID"]})
        old["metadata"]={"model":MODEL,"prompt_version":"fa-ui-v1","generated_at":datetime.now(timezone.utc).isoformat(),"source_file":"data/i18n/pilot.en.json","language":"fa","direction":"rtl","digits":"Latin"}
        OUTPUT.write_text(json.dumps(old,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        time.sleep(6)
    print(f"written={OUTPUT.relative_to(ROOT)} flags={len(report['failures'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
