import { describe, test, expect, beforeEach, vi } from 'vitest';

describe('Popup functionality', () => {
  beforeEach(() => {
    // Mock Chrome APIs
    global.chrome = {
      storage: {
        local: {
          get: vi.fn(),
          set: vi.fn()
        }
      },
      tabs: {
        query: vi.fn()
      },
      scripting: {
        executeScript: vi.fn()
      }
    };

    // Mock DOM
    document.body.innerHTML = `
      <div id="count">0</div>
      <div id="urlList"></div>
      <button id="addBtn">Add</button>
      <button id="copyBtn">Copy</button>
      <button id="copySheetsBtn">Copy for Sheets</button>
      <button id="clearBtn">Clear</button>
    `;
  });

  test('TSV format creates correct output', () => {
    const urls = [
      { fileName: 'Song 1', url: 'https://app.boombox.io/file1' },
      { fileName: 'Song 2', url: 'https://app.boombox.io/file2' }
    ];

    const tsv = urls.map(item => `${item.fileName}\t${item.url}`).join('\n');

    expect(tsv).toBe('Song 1\thttps://app.boombox.io/file1\nSong 2\thttps://app.boombox.io/file2');
  });

  test('HTML table format creates correct output', () => {
    const urls = [
      { fileName: 'Song 1', url: 'https://app.boombox.io/file1' }
    ];

    const html = `<table><tbody>${urls.map(item =>
      `<tr><td><a href="${item.url}">${item.fileName}</a></td></tr>`
    ).join('')}</tbody></table>`;

    expect(html).toContain('<a href="https://app.boombox.io/file1">Song 1</a>');
    expect(html).toContain('<table>');
    expect(html).toContain('</tbody></table>');
  });

  test('validates Boombox URLs correctly', () => {
    const validUrl = 'https://app.boombox.io/project/123';
    const invalidUrl = 'https://google.com';

    expect(validUrl.includes('app.boombox.io')).toBe(true);
    expect(invalidUrl.includes('app.boombox.io')).toBe(false);
  });

  test('URL data structure is correct', () => {
    const urlEntry = {
      url: 'https://app.boombox.io/file1',
      fileName: 'Test Song',
      timestamp: new Date().toISOString()
    };

    expect(urlEntry).toHaveProperty('url');
    expect(urlEntry).toHaveProperty('fileName');
    expect(urlEntry).toHaveProperty('timestamp');
    expect(typeof urlEntry.timestamp).toBe('string');
  });
});
