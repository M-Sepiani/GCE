import { useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, CalendarDays, GitBranch, Layers3, RotateCcw, UserRound, Users, Wrench } from 'lucide-react';
import markdown from '../content/georgian-verbs-and-pronouns.md?raw';
import './georgian-verb-course.css';

const headings = ['Verb forms', 'Time words', 'Pronouns and cases', 'Relative pronouns', 'Practice questions'];
const headingsFa = ['صورت‌های فعل', 'واژه‌های زمانی', 'ضمیرها و حالت‌ها', 'ضمیرهای موصولی', 'تمرین پرسش‌ها'];
const sections = markdown.split(/^## /m).slice(1);
const lessons = sections.slice(0, 5).map(section => section.slice(section.indexOf('\n') + 1).trim());
const references = sections[5]?.slice(sections[5].indexOf('\n') + 1).trim() || '';

function inline(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|<u>[^<]+<\/u>|\[[^\]]+\]\(https?:\/\/[^\s]+?\))/g;
  const result: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index!;
    if (index > end) result.push(text.slice(end, index));
    const token = match[0];
    if (token.startsWith('**')) result.push(<strong key={index}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith('*')) result.push(<em key={index}>{token.slice(1, -1)}</em>);
    else if (token.startsWith('<u>')) result.push(<u key={index}>{token.slice(3, -4)}</u>);
    else {
      const link = token.match(/^\[([^\]]+)\]\((.+)\)$/)!;
      result.push(<a key={index} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>);
    }
    end = index + token.length;
  }
  if (end < text.length) result.push(text.slice(end));
  return result;
}

function MarkdownBlocks({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
  for (let i = 0; i < lines.length;) {
    const line = lines[i].trim();
    const key = i;
    if (!line) { i++; continue; }
    if (line.startsWith('### ')) {
      blocks.push(<h3 key={key}>{inline(line.slice(4))}</h3>);
      i++;
    } else if (line.startsWith('|') && lines[i + 1]?.trim().startsWith('|---')) {
      const header = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      blocks.push(<div className="verb-table-scroll" key={key} tabIndex={0}><table>
        <thead><tr>{header.map((cell, j) => <th key={j} scope="col">{inline(cell)}</th>)}</tr></thead>
        <tbody>{rows.map((row, j) => <tr key={j}>{row.map((cell, k) => <td key={k}>{inline(cell)}</td>)}</tr>)}</tbody>
      </table></div>);
    } else if (line.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) items.push(lines[i++].trim().slice(2));
      blocks.push(<ul key={key} className="verb-notes">{items.map((item, j) => <li key={j}>{inline(item)}</li>)}</ul>);
    } else {
      const paragraph: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(### |\||- )/.test(lines[i].trim())) paragraph.push(lines[i++].trim());
      if (!paragraph.length) { paragraph.push(lines[i++].trim()); }
      blocks.push(<p key={key}>{inline(paragraph.join(' '))}</p>);
    }
  }
  return <>{blocks}</>;
}

const questions = [...lessons[4].matchAll(/^### (I\.\d+\.\d+)\s*\n([\s\S]*?)(?=^### |$(?![\s\S]))/gm)].map(match => {
  const body = match[2];
  const answer = body.match(/\*\*Answer ([აბგდ])\)\*\*\s*([\s\S]*)/);
  const options = [...body.matchAll(/^([აბგდ])\)\s*(.+)$/gm)].map(option => ({ label: option[1], text: option[2].trim() }));
  const prompt = body.split(/^[აბგდ]\)\s*/m)[0].trim();
  return { id: match[1], prompt, options, correct: answer?.[1], explanation: answer?.[2].trim() || '' };
});

// Keep the supplied Markdown as the source of every example and pattern.
const splitTopics = (text: string) => {
  const [intro, ...parts] = text.split(/^### /m);
  return { intro: intro.trim(), parts: parts.map(part => {
    const newline = part.indexOf('\n');
    return { title: part.slice(0, newline).trim(), body: part.slice(newline + 1).trim() };
  }) };
};
const verbTopics = splitTopics(lessons[0]);
const formLines = verbTopics.parts[0].body.split('\n').filter(line => line.startsWith('- **'));
const forms = formLines.map(line => {
  const match = line.match(/^- \*\*(.*?)\*\* uses \*\*(.*?)\*\* (.*)$/);
  if (!match) throw new Error('Unrecognized verb form in course material');
  const [, title, pattern, rest] = match;
  const start = rest.search(/[ა-ჰ]/);
  const meaning = rest.slice(0, start).trim().replace(/^for /, '').replace(/\.$/, '');
  const example = rest.slice(start);
  const boundary = example.search(/[.!?] /);
  return { title, pattern, meaning, georgian: example.slice(0, boundary + 1), translation: example.slice(boundary + 2) };
});
const formGroups = [
  { title: 'Time and results', fa: 'زمان و نتیجه', indexes: [0, 1, 3, 6, 8, 9], icon: Clock3 },
  { title: 'Mood and possibility', fa: 'وجه و امکان', indexes: [2, 4, 5, 7, 10], icon: GitBranch },
];

function PatternParts({ pattern }: { pattern: string }) {
  return <div className="verb-patterns" lang="ka" dir="ltr">
    {pattern.split(' / ').map((form, index) => {
      const [prefix, suffix] = form.split('…');
      return <div className="verb-pattern-group" key={form}>
        {index > 0 && <span className="verb-pattern-or" aria-hidden="true">/</span>}
        <code>{suffix === undefined ? form : <><span className="verb-prefix">{prefix}</span><span className="verb-stem">…</span><span className="verb-suffix">{suffix}</span></>}</code>
      </div>;
    })}
  </div>;
}

function ReferenceTopic({ title, children }: { title: string; children: ReactNode }) {
  return <details className="verb-topic"><summary><Layers3 size={17} aria-hidden="true"/><span>{title}</span><ChevronDown size={16}/></summary><div>{children}</div></details>;
}

function tableFrom(text: string) {
  const lines = text.split('\n');
  const start = lines.findIndex(line => line.trim().startsWith('|'));
  if (start < 0) return null;
  let end = start;
  while (end < lines.length && lines[end].trim().startsWith('|')) end++;
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
  return { before: lines.slice(0, start).join('\n').trim(), header: cells(lines[start]),
    rows: lines.slice(start + 2, end).map(cells), after: lines.slice(end).join('\n').trim() };
}

function PersonExplorer({ text, past = false, fa }: { text: string; past?: boolean; fa: boolean }) {
  const table = tableFrom(text);
  const [person, setPerson] = useState(0);
  if (!table) return <MarkdownBlocks text={text}/>;
  const choices = past ? table.rows.map(row => row[0]) : table.header.slice(1);
  return <>
    {table.before && <MarkdownBlocks text={table.before}/>}
    <div className="verb-explorer">
      <div className="verb-explorer-label"><Users size={17}/> {fa ? 'شخص را انتخاب کنید' : 'Explore by person'}</div>
      <div className="verb-person-buttons">{choices.map((choice, index) => <button type="button" key={choice} aria-pressed={person === index} onClick={() => setPerson(index)}>{choice}</button>)}</div>
      <div className="verb-person-rows" aria-live="polite">
        {(past ? table.header.slice(1) : table.rows.map(row => row[0])).map((label, index) =>
          <div className="verb-person-row" key={label}><span>{label}</span><code dir="ltr">{past ? table.rows[person][index + 1] : table.rows[index][person + 1]}</code></div>)}
      </div>
    </div>
    {table.after && <MarkdownBlocks text={table.after}/>}
    <ReferenceTopic title={fa ? 'جدول کامل' : 'View the complete table'}><MarkdownBlocks text={text.split('\n').filter(line => line.trim().startsWith('|')).join('\n')}/></ReferenceTopic>
  </>;
}

function EndingExplorer({ text }: { text: string }) {
  const table = tableFrom(text);
  const [selected, setSelected] = useState(0);
  if (!table) return <MarkdownBlocks text={text}/>;
  return <>
    {table.before && <MarkdownBlocks text={table.before}/>}
    <div className="verb-ending-list">
      {table.rows.map((row, i) => <div key={row[0]}>
        <button type="button" aria-expanded={selected === i} onClick={() => setSelected(i)}>
          <span lang="ka" dir="ltr">{inline(row[0])}</span><ChevronDown size={16}/>
        </button>
        {selected === i && <div className="verb-ending-detail">{inline(row[1])}</div>}
      </div>)}
    </div>
    {table.after && <MarkdownBlocks text={table.after}/>}
  </>;
}

function TopicCards({ text }: { text: string }) {
  const lines = text.split('\n').filter(line => line.startsWith('- '));
  const intro = text.split('\n').filter(line => !line.startsWith('- ')).join('\n').trim();
  const icons = [UserRound, Layers3, Users, GitBranch];
  return <>
    <MarkdownBlocks text={intro}/>
    <div className="verb-topic-cards">{lines.map((line, i) => {
      const Icon = icons[i % icons.length];
      return <div key={line}><Icon size={20} aria-hidden="true"/><div>{inline(line.slice(2))}</div></div>;
    })}</div>
  </>;
}

function VerbFormsLesson({ fa }: { fa: boolean }) {
  const [index, setIndex] = useState(0);
  const form = forms[index];
  return <>
    <MarkdownBlocks text={verbTopics.intro}/>
    <h3>{verbTopics.parts[0].title}</h3>
    <MarkdownBlocks text={verbTopics.parts[0].body.split('\n').filter(line => !line.startsWith('- **')).join('\n')}/>
    <div className="verb-form-lab">
      <div className="verb-lab-head"><span><Clock3 size={17}/> {fa ? 'کاوش صورت فعل' : 'Verb form explorer'}</span><small>{index + 1} / {forms.length}</small></div>
      <div className="verb-form-map" role="group" aria-label={fa ? 'صورت فعل' : 'Choose a form'}>
        {formGroups.map(group => <div className="verb-form-group" key={group.title}>
          <div className="verb-form-group-title"><group.icon size={16}/> {fa ? group.fa : group.title}</div>
          <div className="verb-form-tiles">{group.indexes.map(i => <button type="button" key={forms[i].title} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <strong>{forms[i].title.split(' · ')[0]}</strong><span lang="ka">{forms[i].title.split(' · ')[1]}</span>
          </button>)}</div>
        </div>)}
      </div>
      <div className="verb-form-display" aria-live="polite">
        <h4>{form.title}</h4>
        <PatternParts pattern={form.pattern}/>
        <div className="verb-pattern-legend"><span><i className="prefix"/> {fa ? 'پیشوند' : 'Prefix'}</span><span><i className="stem"/> {fa ? 'بن' : 'Stem'}</span><span><i className="suffix"/> {fa ? 'پسوند' : 'Suffix'}</span></div>
        <p>{form.meaning}.</p>
        <div className="verb-example"><small>{fa ? 'مثال در جمله' : 'In a sentence'}</small><div lang="ka" dir="ltr">{inline(form.georgian)}</div><p>{form.translation}</p></div>
      </div>
      <div className="verb-quiz-actions"><button type="button" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft size={16}/> {fa ? 'قبلی' : 'Previous form'}</button>
        <button type="button" disabled={index === forms.length - 1} onClick={() => setIndex(i => i + 1)}>{fa ? 'بعدی' : 'Next form'} <ChevronRight size={16}/></button></div>
    </div>
    {verbTopics.parts.slice(1).map((topic, i) => <ReferenceTopic key={topic.title} title={topic.title}>
      {i === 0 || i === 2 ? <PersonExplorer text={topic.body} past={i === 2} fa={fa}/>
        : i === 1 ? <EndingExplorer text={topic.body}/>
        : <TopicCards text={topic.body}/>}
    </ReferenceTopic>)}
  </>;
}

function ClueExplorer({ text, kind, fa }: { text: string; kind: 'time' | 'relative'; fa: boolean }) {
  const [selected, setSelected] = useState(0);
  const lines = text.split('\n').filter(line => line.startsWith('- '));
  const intro = text.split('\n').filter(line => !line.startsWith('- ')).join('\n').trim();
  const icons = kind === 'time' ? [CalendarDays, Clock3, ArrowRight, CalendarDays] : [UserRound, Users, ArrowRight, Wrench];
  return <>
    <MarkdownBlocks text={intro}/>
    {kind === 'time' && <div className="verb-timeline" role="group" aria-label={fa ? 'گذشته، حال، آینده' : 'Past, present, future'}>
      {(fa ? ['گذشته', 'حال', 'آینده'] : ['Past', 'Present', 'Future']).map((label, i) =>
        <button type="button" key={label} aria-pressed={selected === i} className={selected === i || selected === 3 ? 'active' : ''} onClick={() => setSelected(i)}>
          <i/><span>{label}</span><small>{lines[i].match(/\*\*(.*?)\*\*/)?.[1]}</small>
        </button>)}
    </div>}
    {kind === 'relative' && <div className="verb-relative-diagram" aria-hidden="true">
      {['რომელიც', 'რომელმაც', 'რომელსაც', 'რომლითაც'].map((word, i) =>
        <span key={word} className={selected === i ? 'active' : ''} lang="ka">{word}</span>)}
    </div>}
    <div className="verb-clue-grid">
      {lines.map((line, i) => {
        if (kind === 'time' && i < 3) return null;
        const Icon = icons[i];
        const bold = [...line.matchAll(/\*\*(.*?)\*\*/g)];
        const label = kind === 'time' ? bold[0]?.[1] : bold[0]?.[1];
        return <button type="button" key={line} aria-pressed={selected === i} onClick={() => setSelected(i)}><Icon size={20} aria-hidden="true"/><span>{label}</span></button>;
      })}
    </div>
    <div className="verb-clue-result" aria-live="polite">{inline(lines[selected].slice(2))}</div>
  </>;
}

function CaseExplorer({ text, fa }: { text: string; fa: boolean }) {
  const table = tableFrom(text);
  const [selected, setSelected] = useState(0);
  if (!table) return <MarkdownBlocks text={text}/>;
  const icons = [UserRound, Check, ArrowRight, Users];
  const row = table.rows[selected];
  return <>
    <MarkdownBlocks text={table.before}/>
    <div className="verb-role-diagram" aria-hidden="true">
      <div className={selected < 2 ? 'active' : ''}><UserRound size={23}/><span>{fa ? 'انجام‌دهنده' : 'Doer'}</span></div>
      <ArrowRight size={19}/>
      <div><Check size={23}/><span>{fa ? 'عمل' : 'Action'}</span></div>
      <ArrowRight size={19}/>
      <div className={selected === 2 ? 'active' : ''}><Users size={23}/><span>{fa ? 'گیرنده' : 'Receiver'}</span></div>
      <div className={selected === 3 ? 'active' : ''}><Layers3 size={23}/><span>{fa ? 'مالک' : 'Owner'}</span></div>
    </div>
    <div className="verb-case-flow">
      {table.rows.map((item, i) => { const Icon = icons[i]; return <button type="button" key={item[0]} aria-pressed={selected === i} onClick={() => setSelected(i)}><Icon size={20}/><span>{item[0].split(' · ')[0]}</span></button>; })}
    </div>
    <div className="verb-clue-result" aria-live="polite">
      <strong>{row[0]}</strong>
      <div className="verb-case-values"><div><small>{fa ? 'ضمیر' : 'Pronoun'}</small><div lang="ka" dir="ltr">{inline(row[1])}</div></div>
        <div><small>{fa ? 'پایان اسم' : 'Noun ending'}</small><div lang="ka" dir="ltr">{inline(row[2])}</div></div></div>
    </div>
    <MarkdownBlocks text={table.after}/>
  </>;
}

function VisualLesson({ step, fa }: { step: number; fa: boolean }) {
  if (step === 0) return <VerbFormsLesson fa={fa}/>;
  if (step === 1) return <ClueExplorer text={lessons[1]} kind="time" fa={fa}/>;
  if (step === 2) return <CaseExplorer text={lessons[2]} fa={fa}/>;
  return <ClueExplorer text={lessons[3]} kind="relative" fa={fa}/>;
}

export default function GeorgianVerbCourse({ language }: { language: 'en' | 'fa' }) {
  const [step, setStep] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [showReferences, setShowReferences] = useState(false);
  const fa = language === 'fa';
  const labels = fa ? headingsFa : headings;
  const question = questions[questionIndex];
  const chosen = question && choices[question.id];
  const answered = questions.filter(q => choices[q.id]).length;
  const score = questions.filter(q => choices[q.id] === q.correct).length;
  return <details className="lesson-accordion verb-course" data-step={step}>
    <summary><span><strong>{fa ? 'فعل‌ها و ضمیرهای گرجی' : 'Georgian verbs and pronouns'}</strong>
      <small>{fa ? 'درس تعاملی دستور زبان' : 'Interactive grammar course'}</small></span><ChevronDown size={18}/></summary>
    <div className="verb-course-body">
      <div className="verb-course-intro"><BookOpen size={22} aria-hidden="true"/><p>{fa ? 'صورت فعل‌ها، زمان‌ها و ضمیرها را یاد بگیرید و با پرسش‌های آزمون تمرین کنید.' : 'Explore verb forms, time clues and pronouns, then practice with exam questions.'}</p></div>
      <div className="verb-progress" aria-label={fa ? 'بخش درس' : 'Course section'}>
        {labels.map((label, index) => <button key={label} type="button" className={index === step ? 'selected' : ''} aria-current={index === step ? 'step' : undefined} onClick={() => setStep(index)}><span>{index + 1}</span>{label}</button>)}
      </div>
      <div className="verb-lesson" key={step}>
        <h3 className="verb-lesson-title">{step + 1}. {labels[step]}</h3>
        {step < 4 ? <VisualLesson step={step} fa={fa}/> : <>
          <p>{fa ? 'پرسش‌ها و گزینه‌ها از متن آزمون هستند.' : 'Choose an option to see the answer and explanation from the course material.'}</p>
          <div className="verb-quiz">
            <div className="verb-quiz-meta"><span>{question?.id}</span><span>{answered}/{questions.length} · {fa ? 'پاسخ داده شده' : 'answered'}</span></div>
            {question && <>
              <div className="verb-quiz-prompt" lang="ka" dir="ltr"><MarkdownBlocks text={question.prompt}/></div>
              <div className="verb-options" dir="ltr" lang="ka">{question.options.map(option => <button type="button" key={option.label} disabled={!!chosen}
                className={chosen ? option.label === question.correct ? 'right' : chosen === option.label ? 'wrong' : '' : ''}
                onClick={() => setChoices(previous => ({ ...previous, [question.id]: option.label }))}>
                <b>{option.label})</b> {option.text}{chosen && option.label === question.correct && <Check size={16}/>}
              </button>)}</div>
              {chosen && <div role="status" className="verb-feedback"><MarkdownBlocks text={question.explanation}/></div>}
              <div className="verb-quiz-actions">
                <button type="button" disabled={questionIndex === 0} onClick={() => setQuestionIndex(i => i - 1)}>{fa ? 'قبلی' : 'Previous'}</button>
                <button type="button" disabled={questionIndex === questions.length - 1} onClick={() => setQuestionIndex(i => i + 1)}>{fa ? 'بعدی' : 'Next'}</button>
                <button type="button" onClick={() => { setChoices({}); setQuestionIndex(0); }}><RotateCcw size={15}/> {fa ? 'شروع دوباره' : 'Reset'}</button>
              </div>
              {answered > 0 && <p className="verb-score">{fa ? 'پاسخ درست' : 'Correct'} {score}/{answered}</p>}
            </>}
          </div>
        </>}
      </div>
      <div className="verb-navigation">
        <button type="button" disabled={step === 0} onClick={() => setStep(i => i - 1)}><ChevronLeft size={16}/> {fa ? 'بخش قبلی' : 'Previous section'}</button>
        <button type="button" disabled={step === 4} onClick={() => setStep(i => i + 1)}>{fa ? 'بخش بعدی' : 'Next section'} <ChevronRight size={16}/></button>
      </div>
      <button type="button" className="verb-reference-toggle" aria-expanded={showReferences} onClick={() => setShowReferences(v => !v)}>{fa ? 'منابع دستور زبان' : 'Grammar references'}</button>
      {showReferences && <MarkdownBlocks text={references}/>}
    </div>
  </details>;
}
