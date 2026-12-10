// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TranslationAid } from './TranslationAid';

const question = {
  questionId: 'LANG-001',
  questionKa: 'გიორგიმ წელს დაამთავრა უნივერსიტეტი.',
  optionsKa: { 'ა': 'ის', 'ბ': 'მან', 'გ': 'მას', 'დ': 'მის.' },
};

afterEach(cleanup);

describe('TranslationAid', () => {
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

  it('blocks translation during a timed exam by default', () => {
    render(<TranslationAid {...question} language="fa" examActive />);
    expect(screen.getByRole('button', { name: 'ترجمه' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('ترجمه در آزمون زمان‌دار غیرفعال است.')).toBeTruthy();
  });

  it('does not show explanations unless the caller says an explanation is already visible', () => {
    const { rerender } = render(<TranslationAid {...question} language="fa" />);
    fireEvent.click(screen.getByRole('button', { name: 'ترجمه' }));
    expect(screen.queryByText('ترجمهٔ توضیح')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'پنهان‌کردن ترجمه' }));
    rerender(<TranslationAid {...question} language="fa" visibleExplanationOption="გ" />);
    fireEvent.click(screen.getByRole('button', { name: 'ترجمه' }));
    expect(screen.getByText('ترجمهٔ توضیح')).toBeTruthy();
  });
});
