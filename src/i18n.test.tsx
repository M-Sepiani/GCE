// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { t } from './i18n';

function makeStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: makeStorage() });
  Object.defineProperty(window, 'scrollTo', { configurable: true, value: () => {} });
  document.documentElement.lang = '';
  document.documentElement.dir = '';
});
afterEach(cleanup);

describe('app localization', () => {
  it('uses English by default, switches to Persian immediately, and persists RTL preference', async () => {
    const first = render(<App />);
    expect(screen.getByRole('button', { name: 'Dashboard' })).toBeTruthy();
    const nav = [...first.container.querySelectorAll('.sidebar .nav-item')].map((item) => item.textContent?.trim());
    expect(nav.indexOf('Settings')).toBeGreaterThan(nav.indexOf('Practice'));
    expect(nav.indexOf('Settings')).toBeGreaterThan(nav.indexOf('Real Exam'));

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.change(screen.getByLabelText('Display language'), { target: { value: 'fa' } });
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('fa');
    expect(localStorage.getItem('app-language')).toBe('fa');
    expect(screen.getByRole('heading', { name: t('Your study data.', 'fa') })).toBeTruthy();

    first.unmount();
    render(<App />);
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(localStorage.getItem('app-language')).toBe('fa');
  });

  it('traps drawer focus and returns focus to the menu button on Escape', async () => {
    const { container } = render(<App />);
    const menu = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(menu);
    const sidebar = container.querySelector('.sidebar') as HTMLElement;
    await waitFor(() => expect(sidebar.classList.contains('drawer-open')).toBe(true));
    const close = container.querySelector('.sidebar-toggle') as HTMLButtonElement;
    screen.getByRole('button', { name: 'Settings' }).focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(sidebar.classList.contains('drawer-open')).toBe(false);
    expect(document.activeElement).toBe(menu);
  });

  it('interpolates translated placeholders and falls back quietly for missing messages', () => {
    expect(t('{count} sourced lessons', 'fa', { count: 4 })).not.toContain('{count}');
    expect(t('Unregistered source text', 'fa')).toBe('Unregistered source text');
  });
});

