// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import GeorgianVerbCourse from './GeorgianVerbCourse';

afterEach(cleanup);

describe('Georgian verb course', () => {
  it('renders Persian explanations while keeping Georgian forms intact', () => {
    const { container } = render(<GeorgianVerbCourse language="fa"/>);
    fireEvent.click(screen.getByText('فعل‌ها و ضمیرهای گرجی'));
    expect(screen.getByText('معنی هر صورت در جمله')).toBeTruthy();
    const tiles = Array.from(container.querySelectorAll<HTMLButtonElement>('.verb-form-tiles button'));
    for (const tile of tiles) {
      fireEvent.click(tile);
      expect(container.querySelector('.verb-patterns')?.textContent).toContain('…');
      expect(container.querySelector('.verb-example [lang="ka"]')?.textContent).toMatch(/[ა-ჰ]/);
    }
    expect(container.querySelector('.verb-patterns')?.textContent).toBe('გა-ე-…-ებ-ინ-ო-ს/გა-ე-…-ებ-ინ-ო-თ');
    for (const button of Array.from(container.querySelectorAll<HTMLButtonElement>('.verb-progress button'))) fireEvent.click(button);
    const text = (container.textContent || '').replaceAll('Georgian_Language.pdf', '').replaceAll('PDF', '');
    expect(text.match(/[A-Za-z]{2,}/g) || []).toEqual([]);
  });

  it('explores every form and preserves the displayed pattern text', () => {
    const { container } = render(<GeorgianVerbCourse language="en"/>);
    fireEvent.click(screen.getByText('Georgian verbs and pronouns'));
    const tiles = Array.from(container.querySelectorAll<HTMLButtonElement>('.verb-form-tiles button'));
    expect(tiles).toHaveLength(11);
    for (const tile of tiles) {
      fireEvent.click(tile);
      expect(tile.getAttribute('aria-pressed')).toBe('true');
      expect(container.querySelector('.verb-example [lang="ka"]')?.textContent).toMatch(/[ა-ჰ]/);
      expect(container.querySelector('.verb-patterns')?.textContent).toContain('…');
    }
    expect(container.querySelector('.verb-patterns')?.textContent).toBe('გა-ე-…-ებ-ინ-ო-ს/გა-ე-…-ებ-ინ-ო-თ');
    fireEvent.click(screen.getByText('Forms by person'));
    fireEvent.click(within(screen.getByText('Forms by person').closest('details')!).getByRole('button', { name: 'You' }));
    expect(container.querySelector('.verb-person-rows')?.textContent).toContain('…-ებ');
  });

  it('explores time clues and relative pronouns', () => {
    render(<GeorgianVerbCourse language="en"/>);
    fireEvent.click(screen.getByText('Georgian verbs and pronouns'));
    fireEvent.click(screen.getByRole('button', { name: /2 Time words/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Future' }));
    expect(screen.getByText(/tomorrow \/ the day after tomorrow/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /4 Relative pronouns/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Tool' }));
    expect(screen.getByText(/it is the tool used/)).toBeTruthy();
  });

  it('keeps Georgian in the lesson results instead of selector buttons', () => {
    const { container } = render(<GeorgianVerbCourse language="en"/>);
    fireEvent.click(screen.getByText('Georgian verbs and pronouns'));
    for (const section of ['1 Verb forms', '2 Time words', '3 Pronouns and cases', '4 Relative pronouns', '5 Practice questions']) {
      fireEvent.click(screen.getByRole('button', { name: section }));
      const buttons = Array.from(container.querySelectorAll('button'));
      expect(buttons.every(button => !/[ა-ჰ]/.test(button.textContent || ''))).toBe(true);
    }
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect((screen.getByRole('button', { name: 'Check answer' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('navigates the material and checks all six sourced questions', () => {
    render(<GeorgianVerbCourse language="en"/>);
    fireEvent.click(screen.getByText('Georgian verbs and pronouns'));
    expect(screen.getByText('What each form means in a sentence')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /3 Pronouns and cases/ }));
    expect(screen.getByRole('button', { name: 'Nominative' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /5 Practice questions/ }));
    expect(screen.getByText('I.1.1')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /ბ\) მან/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
    expect(screen.getByRole('status').textContent).toContain('Choose მან');
    expect(screen.getByText('Correct 1/1')).toBeTruthy();
    for (const id of ['I.1.7', 'I.1.15', 'I.2.4', 'I.2.5', 'I.2.14']) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText(id)).toBeTruthy();
      expect(screen.getAllByRole('radio', { name: /^[აბგდ]\)/ })).toHaveLength(4);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByText('I.1.1')).toBeTruthy();
  });
});
