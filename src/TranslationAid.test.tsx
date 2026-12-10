// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { applyTranslationOverrides, TranslationAid } from './TranslationAid';
import { t } from './i18n';
import persian from '../data/translations/fa.json';

const question = {
  questionId: 'LANG-001',
  questionKa: 'გიორგიმ წელს დაამთავრა უნივერსიტეტი.',
  optionsKa: { 'ა': 'ის', 'ბ': 'მან', 'გ': 'მას', 'დ': 'მის.' },
};

afterEach(cleanup);

describe('TranslationAid', () => {
  it('lets documented manual overrides take precedence without changing generated records', () => {
    const generated = { translations: { Q1: { question: 'generated question', options: { 'ა': 'generated option', 'ბ': 'second option' } } } };
    const overridden = applyTranslationOverrides(generated, { translations: { Q1: { question: 'reviewed question', options: { 'ა': 'reviewed option' } } } });
    expect(overridden.translations.Q1).toEqual({ question: 'reviewed question', options: { 'ა': 'reviewed option', 'ბ': 'second option' } });
    expect(generated.translations.Q1.question).toBe('generated question');
  });

  it('shows the source and option glosses only after the learner toggles it', () => {
    render(<TranslationAid {...question} language="en" />);
    expect(screen.queryByText(/Giorgi this year finished/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Translate' }));
    expect(screen.getByText(/Giorgi this year finished/)).toBeTruthy();
    expect(screen.getAllByText('He').length).toBeGreaterThan(0);
    expect(screen.getByText('ა')).toBeTruthy();
  });

  it('shows a quiet fallback when a question translation is missing', () => {
    render(<TranslationAid questionId="MISSING" questionKa="ქართული" optionsKa={{ 'ა': 'ტექსტი' }} language="en" />);
    expect(screen.getByText('Translation unavailable.')).toBeTruthy();
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('reveals only reviewed Georgian word meanings with an accessible button and Escape dismissal', () => {
    render(<TranslationAid {...question} questionKa="რა არის ეს? უცნობი." language="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Translate' }));
    const word = screen.getByRole('button', { name: 'რა: what' });
    expect(screen.queryByRole('button', { name: /უცნობი/ })).toBeNull();
    expect(word.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(word);
    expect(screen.getByRole('tooltip').textContent).toBe('what');
    expect(word.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(word, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(word.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the reviewed Persian meaning for a matched word', () => {
    render(<TranslationAid {...question} questionKa="სად არის ეს?" language="fa" />);
    fireEvent.click(screen.getByRole('button', { name: t('Translate', 'fa') }));
    const word = screen.getByRole('button', { name: 'სად: کجا' });
    fireEvent.click(word);
    expect(screen.getByRole('tooltip').textContent).toBe('کجا');
    expect(word.getAttribute('aria-expanded')).toBe('true');
  });

  it('blocks translation during a timed exam by default', () => {
    render(<TranslationAid {...question} language="fa" examActive />);
    expect(screen.getByRole('button', { name: t('Translate', 'fa') }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(t('Translation is disabled during the timed exam.', 'fa'))).toBeTruthy();
  });

  it('allows an opted-in timed-exam gloss without exposing an explanation or answer status', () => {
    const { container } = render(<TranslationAid {...question} language="fa" examActive allowExamTranslation />);
    fireEvent.click(screen.getByRole('button', { name: t('Translate', 'fa') }));
    expect(screen.getByText((persian as any).translations['LANG-001'].question)).toBeTruthy();
    expect(container.querySelector('.gloss-explanation')).toBeNull();
    expect(screen.queryByText(t('Correct answer', 'fa'))).toBeNull();
  });

  it('does not show explanations unless the caller says an explanation is already visible', () => {
    const { rerender } = render(<TranslationAid {...question} language="fa" />);
    fireEvent.click(screen.getByRole('button', { name: t('Translate', 'fa') }));
    expect(screen.queryByText(t('Explanation translation', 'fa'))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('Hide translation', 'fa') }));
    rerender(<TranslationAid {...question} language="fa" visibleExplanationOption="გ" />);
    fireEvent.click(screen.getByRole('button', { name: t('Translate', 'fa') }));
    expect(screen.getByText(t('Explanation translation', 'fa'))).toBeTruthy();
  });
});
