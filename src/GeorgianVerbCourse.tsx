import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, CalendarDays, GitBranch, Layers3, RotateCcw, UserRound, Users, Wrench } from 'lucide-react';
import markdown from '../content/georgian-verbs-and-pronouns.md?raw';
import { translateCourseText } from './georgian-verb-course-fa';
import './georgian-verb-course.css';

const headings = ['Verb forms', 'Time words', 'Pronouns and cases', 'Relative pronouns', 'Practice questions'];
const headingsFa = ['صورت‌های فعل', 'واژه‌های زمانی', 'ضمیرها و حالت‌ها', 'ضمیرهای موصولی', 'تمرین پرسش‌ها'];
const sections = markdown.split(/^## /m).slice(1);
const lessons = sections.slice(0, 5).map(section => section.slice(section.indexOf('\n') + 1).trim());
const references = sections[5]?.slice(sections[5].indexOf('\n') + 1).trim() || '';
const PersianCourse = createContext(false);

function inline(text: string, fa = false): ReactNode[] {
  text = translateCourseText(text, fa);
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
  const fa = useContext(PersianCourse);
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
  for (let i = 0; i < lines.length;) {
    const line = lines[i].trim();
    const key = i;
    if (!line) { i++; continue; }
    if (line.startsWith('### ')) {
      blocks.push(<h3 key={key}>{inline(line.slice(4), fa)}</h3>);
      i++;
    } else if (line.startsWith('|') && lines[i + 1]?.trim().startsWith('|---')) {
      const header = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      blocks.push(<div className="verb-table-scroll" key={key} tabIndex={0}><table>
        <thead><tr>{header.map((cell, j) => <th key={j} scope="col">{inline(cell, fa)}</th>)}</tr></thead>
        <tbody>{rows.map((row, j) => <tr key={j}>{row.map((cell, k) => <td key={k}>{inline(cell, fa)}</td>)}</tr>)}</tbody>
      </table></div>);
    } else if (line.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) items.push(lines[i++].trim().slice(2));
      blocks.push(<ul key={key} className="verb-notes">{items.map((item, j) => <li key={j}>{inline(item, fa)}</li>)}</ul>);
    } else {
      const paragraph: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(### |\||- )/.test(lines[i].trim())) paragraph.push(lines[i++].trim());
      if (!paragraph.length) { paragraph.push(lines[i++].trim()); }
      blocks.push(<p key={key}>{inline(paragraph.join(' '), fa)}</p>);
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
const quizIntro = splitTopics(lessons[4]).intro;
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
  const fa = useContext(PersianCourse);
  return <details className="verb-topic"><summary><Layers3 size={17} aria-hidden="true"/><span>{translateCourseText(title, fa)}</span><ChevronDown size={16}/></summary><div>{children}</div></details>;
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
  const personLabels = fa ? ['من', 'تو', 'او', 'ما', 'شما', 'آنها'] : ['I', 'You', 'Him / her', 'We', 'You (plural/polite)', 'Them'];
  const standardLabels = fa ? ['من', 'تو', 'ما', 'شما', 'او', 'آنها'] : ['I', 'You', 'We', 'You (plural/polite)', 'He / she', 'They'];
  return <>
    {table.before && <MarkdownBlocks text={table.before}/>}
    <div className="verb-explorer">
      <div className="verb-explorer-label"><Users size={17}/> {fa ? 'شخص را انتخاب کنید' : 'Explore by person'}</div>
      <div className="verb-person-buttons">{choices.map((choice, index) => <button type="button" key={choice} aria-pressed={person === index} onClick={() => setPerson(index)}>{(past ? personLabels : standardLabels)[index]}</button>)}</div>
      <div className="verb-person-rows" aria-live="polite">
        <div className="verb-person-current" lang="ka" dir="ltr">{past ? choices[person] : choices[person].split(' · ')[0]}</div>
        {(past ? table.header.slice(1) : table.rows.map(row => row[0])).map((label, index) =>
          <div className="verb-person-row" key={label}><span>{translateCourseText(label, fa)}</span><code dir="ltr">{past ? table.rows[person][index + 1] : table.rows[index][person + 1]}</code></div>)}
      </div>
    </div>
    {table.after && <MarkdownBlocks text={table.after}/>}
    <ReferenceTopic title={fa ? 'جدول کامل' : 'View the complete table'}><MarkdownBlocks text={text.split('\n').filter(line => line.trim().startsWith('|')).join('\n')}/></ReferenceTopic>
  </>;
}

function EndingExplorer({ text, fa }: { text: string; fa: boolean }) {
  const table = tableFrom(text);
  const [selected, setSelected] = useState(0);
  if (!table) return <MarkdownBlocks text={text}/>;
  const labels = ['Ongoing past', 'Another past pattern', 'Stem endings', 'Present forms', 'Prefixes', 'Future stem', 'Completed past', 'Should / may', 'May / if'];
  const labelsFa = ['گذشته استمراری', 'الگوی دیگر گذشته', 'پایان بن', 'صورت‌های حال', 'پیشوندها', 'بن آینده', 'گذشته کامل', 'باید / شاید', 'شاید / اگر'];
  return <>
    {table.before && <MarkdownBlocks text={table.before}/>}
    <div className="verb-ending-explorer">
      <div className="verb-person-buttons">{table.rows.map((row, i) =>
        <button type="button" key={row[0]} aria-pressed={selected === i} onClick={() => setSelected(i)}>{(fa ? labelsFa : labels)[i]}</button>)}</div>
      <div className="verb-ending-detail" aria-live="polite">
        <div dir="auto">{inline(table.rows[selected][0], fa)}</div>
        <p>{inline(table.rows[selected][1], fa)}</p>
      </div>
    </div>
    {table.after && <MarkdownBlocks text={table.after}/>}
  </>;
}

function TopicCards({ text }: { text: string }) {
  const fa = useContext(PersianCourse);
  const lines = text.split('\n').filter(line => line.startsWith('- '));
  const intro = text.split('\n').filter(line => !line.startsWith('- ')).join('\n').trim();
  const icons = [UserRound, Layers3, Users, GitBranch];
  return <>
    <MarkdownBlocks text={intro}/>
    <div className="verb-topic-cards">{lines.map((line, i) => {
      const Icon = icons[i % icons.length];
      return <div key={line}><Icon size={20} aria-hidden="true"/><div>{inline(line.slice(2), fa)}</div></div>;
    })}</div>
  </>;
}

function VerbFormsLesson({ fa }: { fa: boolean }) {
  const [index, setIndex] = useState(0);
  const form = forms[index];
  return <>
    <MarkdownBlocks text={verbTopics.intro}/>
    <h3>{translateCourseText(verbTopics.parts[0].title, fa)}</h3>
    <MarkdownBlocks text={verbTopics.parts[0].body.split('\n').filter(line => !line.startsWith('- **')).join('\n')}/>
    <div className="verb-form-lab">
      <div className="verb-lab-head"><span><Clock3 size={17}/> {fa ? 'کاوش صورت فعل' : 'Verb form explorer'}</span><small>{index + 1} / {forms.length}</small></div>
      <p className="verb-select-hint">{fa ? 'یک صورت را انتخاب کنید تا الگو و مثال آن را ببینید.' : 'Select a form to see its pattern and example.'}</p>
      <div className="verb-form-map" role="group" aria-label={fa ? 'صورت فعل' : 'Choose a form'}>
        {formGroups.map(group => <div className="verb-form-group" key={group.title}>
          <div className="verb-form-group-title"><group.icon size={16}/> {fa ? group.fa : group.title}</div>
          <div className="verb-form-tiles">{group.indexes.map(i => <button type="button" key={forms[i].title} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <strong>{translateCourseText(forms[i].title.split(' · ')[0], fa)}</strong>
          </button>)}</div>
        </div>)}
      </div>
      <div className="verb-form-display" aria-live="polite">
        <h4>{translateCourseText(form.title, fa)}</h4>
        <PatternParts pattern={form.pattern}/>
        <div className="verb-pattern-legend"><span><i className="prefix"/> {fa ? 'پیشوند' : 'Prefix'}</span><span><i className="stem"/> {fa ? 'بن' : 'Stem'}</span><span><i className="suffix"/> {fa ? 'پسوند' : 'Suffix'}</span></div>
        <p>{translateCourseText(form.meaning, fa)}.</p>
        <div className="verb-example"><small>{fa ? 'مثال در جمله' : 'In a sentence'}</small><div lang="ka" dir="ltr">{inline(form.georgian)}</div><p>{translateCourseText(form.translation, fa)}</p></div>
      </div>
      <div className="verb-quiz-actions"><button type="button" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft size={16}/> {fa ? 'قبلی' : 'Previous form'}</button>
        <button type="button" disabled={index === forms.length - 1} onClick={() => setIndex(i => i + 1)}>{fa ? 'بعدی' : 'Next form'} <ChevronRight size={16}/></button></div>
    </div>
    {verbTopics.parts.slice(1).map((topic, i) => <ReferenceTopic key={topic.title} title={topic.title}>
      {i === 0 || i === 2 ? <PersonExplorer text={topic.body} past={i === 2} fa={fa}/>
        : i === 1 ? <EndingExplorer text={topic.body} fa={fa}/>
        : <TopicCards text={topic.body}/>}
    </ReferenceTopic>)}
  </>;
}

function ClueExplorer({ text, kind, fa }: { text: string; kind: 'time' | 'relative'; fa: boolean }) {
  const [selected, setSelected] = useState(0);
  const lines = text.split('\n').filter(line => line.startsWith('- '));
  const intro = text.split('\n').filter(line => !line.startsWith('- ')).join('\n').trim();
  const icons = kind === 'time' ? [CalendarDays, Clock3, ArrowRight, CalendarDays] : [UserRound, Users, ArrowRight, Wrench];
  const line = lines[selected].slice(2);
  const word = line.match(/\*\*(.*?)\*\*/)?.[1];
  const [before, after] = line.split(' → ');
  return <>
    <MarkdownBlocks text={intro}/>
    {kind === 'time' && <div className="verb-timeline" role="group" aria-label={fa ? 'گذشته، حال، آینده' : 'Past, present, future'}>
      {(fa ? ['گذشته', 'حال', 'آینده'] : ['Past', 'Present', 'Future']).map((label, i) =>
        <button type="button" key={label} aria-pressed={selected === i} className={selected === i || selected === 3 ? 'active' : ''} onClick={() => setSelected(i)}>
          <i/><span>{label}</span>
        </button>)}
    </div>}
    <div className="verb-clue-grid">
      {lines.map((line, i) => {
        if (kind === 'time' && i < 3) return null;
        const Icon = icons[i];
        const label = kind === 'time' ? (fa ? 'امروز' : 'Today') :
          (fa ? ['انجام‌دهنده', 'انجام‌دهنده گذشته', 'گیرنده', 'ابزار'] : ['Doer', 'Completed action', 'Receiver', 'Tool'])[i];
        return <button type="button" key={line} aria-pressed={selected === i} onClick={() => setSelected(i)}><Icon size={20} aria-hidden="true"/><span>{label}</span></button>;
      })}
    </div>
    <div className="verb-clue-result" aria-live="polite">
      {word && <div className="verb-clue-word" lang="ka" dir="ltr">{word}</div>}
      <div>{inline(kind === 'time' ? after : before, fa)}</div>
    </div>
  </>;
}

function CaseExplorer({ text, fa }: { text: string; fa: boolean }) {
  const table = tableFrom(text);
  const [selected, setSelected] = useState(0);
  if (!table) return <MarkdownBlocks text={text}/>;
  const icons = [UserRound, Check, ArrowRight, Users];
  const labels = fa ? ['فاعلی حال', 'فاعلی گذشته', 'گیرنده', 'ملکی'] : ['Nominative', 'Ergative', 'Dative', 'Genitive'];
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
      {table.rows.map((item, i) => { const Icon = icons[i]; return <button type="button" key={item[0]} aria-pressed={selected === i} onClick={() => setSelected(i)}><Icon size={16}/><span>{labels[i]}</span></button>; })}
    </div>
    <div className="verb-clue-result" aria-live="polite">
      <strong>{translateCourseText(row[0], fa)}</strong>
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
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [showReferences, setShowReferences] = useState(false);
  const lessonHeading = useRef<HTMLHeadingElement>(null);
  const goToStep = (index: number, moveFocus = false) => {
    setStep(index);
    if (moveFocus) requestAnimationFrame(() => {
      const heading = lessonHeading.current;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      if (heading.getBoundingClientRect().top < 0 || heading.getBoundingClientRect().bottom > window.innerHeight)
        heading.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
  };
  const fa = language === 'fa';
  const labels = fa ? headingsFa : headings;
  const question = questions[questionIndex];
  const chosen = question && choices[question.id];
  const answered = questions.filter(q => choices[q.id]).length;
  const score = questions.filter(q => choices[q.id] === q.correct).length;
  return <PersianCourse.Provider value={fa}><details className="lesson-accordion verb-course" data-step={step} lang={fa ? 'fa' : 'en'}>
    <summary><span><strong>{fa ? 'فعل‌ها و ضمیرهای گرجی' : 'Georgian verbs and pronouns'}</strong>
      <small>{fa ? 'درس تعاملی دستور زبان' : 'Interactive grammar course'}</small></span><ChevronDown size={18}/></summary>
    <div className="verb-course-body">
      <div className="verb-course-intro"><BookOpen size={22} aria-hidden="true"/><p>{fa ? 'صورت فعل‌ها، زمان‌ها و ضمیرها را یاد بگیرید و با پرسش‌های آزمون تمرین کنید.' : 'Explore verb forms, time clues and pronouns, then practice with exam questions.'}</p></div>
      <div className="verb-progress" aria-label={fa ? 'بخش درس' : 'Course section'}>
        {labels.map((label, index) => <button key={label} type="button" className={index === step ? 'selected' : ''} aria-current={index === step ? 'step' : undefined} onClick={() => goToStep(index)}><span>{index + 1}</span>{label}</button>)}
      </div>
      <div className="verb-lesson" key={step}>
        <h3 className="verb-lesson-title" ref={lessonHeading} tabIndex={-1}>{step + 1}. {labels[step]}</h3>
        {step < 4 ? <VisualLesson step={step} fa={fa}/> : <>
          <MarkdownBlocks text={quizIntro}/>
          <p>{fa ? 'گزینه‌ای را انتخاب کنید و پاسخ را بررسی کنید.' : 'Choose an option, then check your answer to see the explanation.'}</p>
          <div className="verb-quiz">
            <div className="verb-quiz-meta"><span>{question?.id}</span><span>{answered}/{questions.length} · {fa ? 'پاسخ داده شده' : 'answered'}</span></div>
            {question && <>
              <div className="verb-quiz-prompt" lang="ka" dir="ltr"><MarkdownBlocks text={question.prompt}/></div>
              <fieldset className="verb-options" dir="ltr" lang="ka">
                <legend className="verb-sr-only">{fa ? 'گزینه پاسخ' : 'Answer options'}</legend>
                {question.options.map(option => <label key={option.label}
                  className={chosen ? option.label === question.correct ? 'right' : chosen === option.label ? 'wrong' : '' : drafts[question.id] === option.label ? 'draft' : ''}>
                  <input type="radio" name={question.id} checked={(chosen || drafts[question.id]) === option.label} disabled={!!chosen}
                    onChange={() => setDrafts(previous => ({ ...previous, [question.id]: option.label }))}/>
                  <b>{option.label})</b> <span>{option.text}</span>{chosen && option.label === question.correct && <Check size={16}/>}
                </label>)}
              </fieldset>
              {!chosen && <button type="button" className="verb-check-answer" disabled={!drafts[question.id]}
                onClick={() => setChoices(previous => ({ ...previous, [question.id]: drafts[question.id] }))}>
                <Check size={16}/> {fa ? 'بررسی پاسخ' : 'Check answer'}
              </button>}
              {chosen && <div role="status" className="verb-feedback">
                <strong>{chosen === question.correct ? (fa ? 'پاسخ درست' : 'Correct') : (fa ? 'پاسخ نادرست' : 'Incorrect')}</strong>
                {chosen !== question.correct && <span> · {fa ? 'گزینه درست' : 'Correct answer'}: <b lang="ka">{question.correct})</b></span>}
                <MarkdownBlocks text={question.explanation}/>
              </div>}
              <div className="verb-quiz-actions">
                <button type="button" disabled={questionIndex === 0} onClick={() => setQuestionIndex(i => i - 1)}>{fa ? 'قبلی' : 'Previous'}</button>
                <button type="button" disabled={questionIndex === questions.length - 1} onClick={() => setQuestionIndex(i => i + 1)}>{fa ? 'بعدی' : 'Next'}</button>
                <button type="button" onClick={() => { setChoices({}); setDrafts({}); setQuestionIndex(0); }}><RotateCcw size={15}/> {fa ? 'شروع دوباره' : 'Reset'}</button>
              </div>
              {answered > 0 && <p className="verb-score">{fa ? 'پاسخ درست' : 'Correct'} {score}/{answered}</p>}
            </>}
          </div>
        </>}
      </div>
      <div className="verb-navigation">
        <button type="button" disabled={step === 0} onClick={() => goToStep(step - 1, true)}><ChevronLeft size={16}/> {fa ? 'بخش قبلی' : 'Previous section'}</button>
        <button type="button" disabled={step === 4} onClick={() => goToStep(step + 1, true)}>{fa ? 'بخش بعدی' : 'Next section'} <ChevronRight size={16}/></button>
      </div>
      <button type="button" className="verb-reference-toggle" aria-expanded={showReferences} onClick={() => setShowReferences(v => !v)}>{fa ? 'منابع دستور زبان' : 'Grammar references'}</button>
      {showReferences && <MarkdownBlocks text={references}/>}
    </div>
  </details></PersianCourse.Provider>;
}
