// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GeorgianVerbCourse from './GeorgianVerbCourse';

describe('Georgian verb course', () => {
  it('navigates the material and checks all six sourced questions', () => {
    render(<GeorgianVerbCourse language="en"/>);
    fireEvent.click(screen.getByText('Georgian verbs and pronouns'));
    expect(screen.getByText('What each form means in a sentence')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /3 Pronouns and cases/ }));
    expect(screen.getByText(/Doer in a common present/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /5 Practice questions/ }));
    expect(screen.getByText('I.1.1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /ბ\) მან/ }));
    expect(screen.getByRole('status').textContent).toContain('Choose მან');
    expect(screen.getByText('Correct 1/1')).toBeTruthy();
    for (const id of ['I.1.7', 'I.1.15', 'I.2.4', 'I.2.5', 'I.2.14']) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText(id)).toBeTruthy();
      expect(screen.getAllByRole('button', { name: /^[აბგდ]\)/ })).toHaveLength(4);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByText('I.1.1')).toBeTruthy();
  });
});
