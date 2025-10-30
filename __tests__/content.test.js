import { describe, test, expect, beforeEach } from 'vitest';

describe('Content script selector logic', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('finds file name from h1 element', () => {
    document.body.innerHTML = '<h1>My Song Title</h1>';

    const selectors = ['h1', '.file-name', '.track-title', '[data-file-name]', 'title'];
    let fileName = 'Unknown File';

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        fileName = element.textContent.trim() || element.getAttribute('data-file-name');
        if (fileName) break;
      }
    }

    expect(fileName).toBe('My Song Title');
  });

  test('finds file name from data attribute', () => {
    document.body.innerHTML = '<div data-file-name="Track Name"></div>';

    const selectors = ['h1', '.file-name', '.track-title', '[data-file-name]', 'title'];
    let fileName = 'Unknown File';

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        fileName = text || element.getAttribute('data-file-name');
        if (fileName) break;
      }
    }

    expect(fileName).toBe('Track Name');
  });

  test('returns Unknown File when no selectors match', () => {
    document.body.innerHTML = '<div>No matching elements</div>';

    const selectors = ['h1', '.file-name', '.track-title', '[data-file-name]', 'title'];
    let fileName = 'Unknown File';

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        fileName = element.textContent.trim() || element.getAttribute('data-file-name');
        if (fileName) break;
      }
    }

    expect(fileName).toBe('Unknown File');
  });

  test('prioritizes selectors correctly', () => {
    document.body.innerHTML = `
      <h1>H1 Title</h1>
      <div class="file-name">File Name Title</div>
    `;

    const selectors = ['h1', '.file-name', '.track-title', '[data-file-name]', 'title'];
    let fileName = 'Unknown File';

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        fileName = element.textContent.trim() || element.getAttribute('data-file-name');
        if (fileName) break;
      }
    }

    expect(fileName).toBe('H1 Title');
  });

  test('handles whitespace in element text', () => {
    document.body.innerHTML = '<h1>  Whitespace Song  </h1>';

    const selectors = ['h1', '.file-name', '.track-title', '[data-file-name]', 'title'];
    let fileName = 'Unknown File';

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        fileName = element.textContent.trim() || element.getAttribute('data-file-name');
        if (fileName) break;
      }
    }

    expect(fileName).toBe('Whitespace Song');
  });
});
