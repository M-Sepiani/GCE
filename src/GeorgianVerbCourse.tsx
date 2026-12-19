import { useState, type ReactNode } from 'react';
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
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
        {step < 4 ? <MarkdownBlocks text={lessons[step]}/> : <>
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
