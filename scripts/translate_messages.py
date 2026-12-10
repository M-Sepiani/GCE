#!/usr/bin/env python3
"""Translate extracted English UI/content messages into Persian offline."""
import hashlib, http.client, json, os, random, re, time, urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data/i18n/messages.en.json'
OUTPUT=ROOT/'data/i18n/messages.fa.json'
REPORT=ROOT/'data/i18n/messages.fa.review.json'
VERSION='fa-messages-v1'
MODEL=os.getenv('GEMINI_MODEL','gemini-3.5-flash-lite')
ENDPOINT=os.getenv('GEMINI_API_ENDPOINT','https://generativelanguage.googleapis.com/v1beta')
SCHEMA={'type':'ARRAY','items':{'type':'OBJECT','properties':{'id':{'type':'STRING'},'translation':{'type':'STRING'}},'required':['id','translation']}}
digits=str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789')

def sha(s): return hashlib.sha256(s.encode('utf-8')).hexdigest()

def main():
 src=json.loads(SOURCE.read_text(encoding='utf-8'))['messages']
 old=json.loads(OUTPUT.read_text(encoding='utf-8')) if OUTPUT.exists() else {'metadata':{},'messages':{}}
 report={'failures':[]}; current=old.get('metadata',{}).get('model')==MODEL and old.get('metadata',{}).get('prompt_version')==VERSION
 todo=[{'id':k,'text':v} for k,v in src.items() if not current or old.get('messages',{}).get(k,{}).get('source_hash')!=sha(v)]
 print(f'messages={len(src)} pending={len(todo)} model={MODEL}')
 api_key=os.getenv('GEMINI_API_KEY') or os.getenv('GOOGLE_API_KEY')
 if todo and not api_key: raise SystemExit('Set GEMINI_API_KEY or GOOGLE_API_KEY in the process environment.')
 for pos in range(0,len(todo),20):
  batch=todo[pos:pos+20]
  prompt={'task':'Translate app interface messages and short educational copy from English into Persian.', 'rules':['Use grammatical, concise, readable standard modern Persian.','Preserve meaning, names, facts, citations, placeholders, and numbers; use Latin digits.','Keep Georgian terms embedded in Georgian script and add a short Persian gloss in parentheses when useful.','Use the glossary consistently: citizenship شهروندی; exam آزمون; section بخش; pass قبولی; practice تمرین.','Keep UI labels natural and concise; do not add or remove information.','Return only a JSON array with the exact IDs and Persian translations.'], 'items':batch}
  body=json.dumps({'contents':[{'parts':[{'text':json.dumps(prompt,ensure_ascii=False)}]}],'generationConfig':{'temperature':0.1,'responseMimeType':'application/json','responseSchema':SCHEMA}},ensure_ascii=False).encode()
  req=urllib.request.Request(f'{ENDPOINT.rstrip("/")}/models/{MODEL}:generateContent',data=body,headers={'Content-Type':'application/json','x-goog-api-key':api_key},method='POST')
  for attempt in range(7):
   try:
    with urllib.request.urlopen(req,timeout=90) as response: payload=json.loads(response.read())
    rows=json.loads(payload['candidates'][0]['content']['parts'][0]['text']);break
   except (urllib.error.HTTPError,urllib.error.URLError,http.client.HTTPException,TimeoutError,ValueError,KeyError,IndexError) as error:
    if attempt==6:
     detail=error.read(800).decode('utf-8','replace') if isinstance(error,urllib.error.HTTPError) else ''
     raise RuntimeError(f'Gemini request failed: {type(error).__name__} {detail}') from error
    time.sleep(min(60,2**attempt)+random.random())
  expected={x['id']:x['text'] for x in batch}
  for row in rows:
   key=row.get('id'); original=expected.pop(key,None); translated=row.get('translation','').strip().translate(digits)
   if original is None: report['failures'].append({'id':key,'issues':['unknown response ID']}); continue
   issues=[]
   if not translated: issues.append('empty translation')
   if sorted(re.findall(r'\d+',original))!=sorted(re.findall(r'\d+',translated)): issues.append('numbers/citations need review')
   if sorted(re.findall(r'\{[^}]+\}',original))!=sorted(re.findall(r'\{[^}]+\}',translated)): issues.append('placeholder changed')
   old.setdefault('messages',{})[key]={'translation':translated,'source_hash':sha(original)}
   if issues: report['failures'].append({'id':key,'issues':issues})
  for key in expected: report['failures'].append({'id':key,'issues':['missing response ID']})
  old['metadata']={'language':'fa','direction':'rtl','digits':'Latin','model':MODEL,'prompt_version':VERSION,'generated_at':datetime.now(timezone.utc).isoformat(),'source_file':'data/i18n/messages.en.json'}
  OUTPUT.write_text(json.dumps(old,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
  if pos+20<len(todo):time.sleep(6)
 print(f'written={OUTPUT.relative_to(ROOT)} flags={len(report["failures"])}')
 return 0

if __name__=='__main__': raise SystemExit(main())
