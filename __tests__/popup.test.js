import { describe, test, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

describe('Popup functionality', () => {
  let mockChrome;
  let dom;
  let popupModule;

  beforeEach(async () => {
    // Setup DOM
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <body>
          <div id="count">0</div>
          <div id="urlList"></div>
          <button id="addBtn">Add</button>
          <button id="copyBtn">Copy</button>
          <button id="copySheetsBtn">Copy for Sheets</button>
          <button id="clearBtn">Clear</button>
        </body>
      </html>
    `);

    global.document = dom.window.document;
    global.window = dom.window;
    global.navigator = {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
        write: vi.fn().mockResolvedValue(undefined)
      }
    };
    global.ClipboardItem = class ClipboardItem {
      constructor(data) {
        this.data = data;
      }
    };
    global.Blob = class Blob {
      constructor(content, options) {
        this.content = content;
        this.options = options;
      }
    };
    global.alert = vi.fn();
    global.confirm = vi.fn();
    global.setTimeout = vi.fn((fn) => fn());
    global.module = { exports: {} };

    // Mock Chrome APIs
    mockChrome = {
      storage: {
        local: {
          get: vi.fn().mockResolvedValue({ boomboxUrls: [] }),
          set: vi.fn().mockResolvedValue(undefined)
        }
      },
      tabs: {
        query: vi.fn()
      },
      scripting: {
        executeScript: vi.fn()
      }
    };
    global.chrome = mockChrome;

    // Import popup module (module.exports is set in popup.js)
    popupModule = await import('../popup.js');
  });

  describe('Helper functions', () => {
    test('getStoredUrls returns empty array when no data', async () => {
      mockChrome.storage.local.get.mockResolvedValue({});
      const urls = await popupModule.getStoredUrls();
      expect(urls).toEqual([]);
    });

    test('getStoredUrls returns stored URLs', async () => {
      const mockUrls = [{ url: 'test', fileName: 'Test' }];
      mockChrome.storage.local.get.mockResolvedValue({ boomboxUrls: mockUrls });
      const urls = await popupModule.getStoredUrls();
      expect(urls).toEqual(mockUrls);
    });

    test('saveUrls stores URLs correctly', async () => {
      const urls = [{ url: 'test', fileName: 'Test' }];
      await popupModule.saveUrls(urls);
      expect(mockChrome.storage.local.set).toHaveBeenCalledWith({ boomboxUrls: urls });
    });

    test('getFileNameFromTab extracts file name', async () => {
      mockChrome.scripting.executeScript.mockResolvedValue([{ result: 'Test Song' }]);
      const fileName = await popupModule.getFileNameFromTab({ id: 1 });
      expect(fileName).toBe('Test Song');
    });

    test('getFileNameFromTab returns default on error', async () => {
      mockChrome.scripting.executeScript.mockRejectedValue(new Error('Failed'));
      const fileName = await popupModule.getFileNameFromTab({ id: 1 });
      expect(fileName).toBe('Unknown File');
    });
  });

  describe('Button handlers', () => {
    test('handleAddUrl adds URL on Boombox page', async () => {
      mockChrome.tabs.query.mockResolvedValue([{
        id: 1,
        url: 'https://app.boombox.io/track'
      }]);
      mockChrome.scripting.executeScript.mockResolvedValue([{ result: 'Test Track' }]);
      mockChrome.storage.local.get.mockResolvedValue({ boomboxUrls: [] });

      await popupModule.handleAddUrl();

      expect(mockChrome.storage.local.set).toHaveBeenCalledWith({
        boomboxUrls: [expect.objectContaining({
          url: 'https://app.boombox.io/track',
          fileName: 'Test Track'
        })]
      });
    });

    test('handleAddUrl alerts on non-Boombox page', async () => {
      mockChrome.tabs.query.mockResolvedValue([{
        id: 1,
        url: 'https://google.com'
      }]);

      await popupModule.handleAddUrl();

      expect(global.alert).toHaveBeenCalledWith('This extension only works on app.boombox.io pages');
      expect(mockChrome.storage.local.set).not.toHaveBeenCalled();
    });

    test('handleCopyTsv copies TSV format', async () => {
      mockChrome.storage.local.get.mockResolvedValue({
        boomboxUrls: [
          { fileName: 'Song 1', url: 'https://app.boombox.io/file1' },
          { fileName: 'Song 2', url: 'https://app.boombox.io/file2' }
        ]
      });

      await popupModule.handleCopyTsv();

      expect(global.navigator.clipboard.writeText).toHaveBeenCalledWith(
        'Song 1\thttps://app.boombox.io/file1\nSong 2\thttps://app.boombox.io/file2'
      );
    });

    test('handleCopyTsv alerts when no URLs', async () => {
      mockChrome.storage.local.get.mockResolvedValue({ boomboxUrls: [] });

      await popupModule.handleCopyTsv();

      expect(global.alert).toHaveBeenCalledWith('No URLs to copy');
      expect(global.navigator.clipboard.writeText).not.toHaveBeenCalled();
    });

    test('handleCopySheets copies HTML format', async () => {
      mockChrome.storage.local.get.mockResolvedValue({
        boomboxUrls: [{ fileName: 'Song 1', url: 'https://app.boombox.io/file1' }]
      });

      await popupModule.handleCopySheets();

      expect(global.navigator.clipboard.write).toHaveBeenCalled();
      const clipboardItems = global.navigator.clipboard.write.mock.calls[0][0];
      expect(clipboardItems).toHaveLength(1);
      const clipboardItem = clipboardItems[0];
      expect(clipboardItem.data['text/html'].content[0]).toContain('<a href="https://app.boombox.io/file1">Song 1</a>');
    });

    test('handleClearAll clears URLs after confirmation', async () => {
      global.confirm.mockReturnValue(true);

      await popupModule.handleClearAll();

      expect(mockChrome.storage.local.set).toHaveBeenCalledWith({ boomboxUrls: [] });
    });

    test('handleClearAll does nothing when cancelled', async () => {
      global.confirm.mockReturnValue(false);

      await popupModule.handleClearAll();

      expect(mockChrome.storage.local.set).not.toHaveBeenCalled();
    });
  });

  describe('Configuration', () => {
    test('BUTTON_CONFIG has all buttons mapped', () => {
      expect(popupModule.BUTTON_CONFIG).toHaveLength(4);
      expect(popupModule.BUTTON_CONFIG.map(c => c.id)).toEqual(['addBtn', 'copyBtn', 'copySheetsBtn', 'clearBtn']);
      expect(popupModule.BUTTON_CONFIG.every(c => typeof c.handler === 'function')).toBe(true);
    });
  });

  describe('Display updates', () => {
    test('updateDisplay shows URL count', async () => {
      mockChrome.storage.local.get.mockResolvedValue({
        boomboxUrls: [
          { fileName: 'Song 1', url: 'https://app.boombox.io/file1' },
          { fileName: 'Song 2', url: 'https://app.boombox.io/file2' }
        ]
      });

      await popupModule.updateDisplay();

      expect(document.getElementById('count').textContent).toBe('2');
    });

    test('updateDisplay disables copy buttons when empty', async () => {
      mockChrome.storage.local.get.mockResolvedValue({ boomboxUrls: [] });

      await popupModule.updateDisplay();

      expect(document.getElementById('copyBtn').disabled).toBe(true);
      expect(document.getElementById('copySheetsBtn').disabled).toBe(true);
    });

    test('updateDisplay enables copy buttons when URLs exist', async () => {
      mockChrome.storage.local.get.mockResolvedValue({
        boomboxUrls: [{ fileName: 'Song 1', url: 'https://app.boombox.io/file1' }]
      });

      await popupModule.updateDisplay();

      expect(document.getElementById('copyBtn').disabled).toBe(false);
      expect(document.getElementById('copySheetsBtn').disabled).toBe(false);
    });
  });
});
