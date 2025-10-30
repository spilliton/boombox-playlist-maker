import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('background.js', () => {
  let mockChrome;

  beforeEach(() => {
    // Clear module cache to ensure fresh import
    vi.resetModules();

    // Mock chrome APIs
    mockChrome = {
      commands: {
        onCommand: {
          addListener: vi.fn()
        }
      },
      tabs: {
        query: vi.fn()
      },
      scripting: {
        executeScript: vi.fn()
      },
      storage: {
        local: {
          get: vi.fn(),
          set: vi.fn()
        }
      }
    };
    global.chrome = mockChrome;
  });

  it('should register command listener on load', async () => {
    // Import the background script (this will execute it)
    await import('../background.js');

    expect(mockChrome.commands.onCommand.addListener).toHaveBeenCalledWith(
      expect.any(Function)
    );
  });

  it('should add URL when add-url command is triggered on Boombox page', async () => {
    const mockTab = {
      id: 1,
      url: 'https://app.boombox.io/some-track'
    };

    mockChrome.tabs.query.mockResolvedValue([mockTab]);
    mockChrome.scripting.executeScript.mockResolvedValue([
      { result: 'Test Track Name' }
    ]);
    mockChrome.storage.local.get.mockResolvedValue({ boomboxUrls: [] });
    mockChrome.storage.local.set.mockResolvedValue(undefined);

    // Get the command listener function
    await import('../background.js');
    const calls = mockChrome.commands.onCommand.addListener.mock.calls;
    const commandListener = calls[calls.length - 1][0];

    // Trigger the add-url command
    await commandListener('add-url');

    // Verify the URL was added
    expect(mockChrome.storage.local.set).toHaveBeenCalledWith({
      boomboxUrls: [
        expect.objectContaining({
          url: 'https://app.boombox.io/some-track',
          fileName: 'Test Track Name',
          timestamp: expect.any(String)
        })
      ]
    });
  });

  it('should not add URL when not on Boombox page', async () => {
    const mockTab = {
      id: 1,
      url: 'https://www.google.com'
    };

    mockChrome.tabs.query.mockResolvedValue([mockTab]);

    // Get the command listener function
    await import('../background.js');
    const calls = mockChrome.commands.onCommand.addListener.mock.calls;
    const commandListener = calls[calls.length - 1][0];

    // Trigger the add-url command
    await commandListener('add-url');

    // Verify storage was not updated
    expect(mockChrome.storage.local.set).not.toHaveBeenCalled();
  });

  it('should append to existing URLs', async () => {
    const existingUrls = [
      { url: 'https://app.boombox.io/track1', fileName: 'Track 1', timestamp: '2023-01-01T00:00:00.000Z' }
    ];

    const mockTab = {
      id: 1,
      url: 'https://app.boombox.io/track2'
    };

    mockChrome.tabs.query.mockResolvedValue([mockTab]);
    mockChrome.scripting.executeScript.mockResolvedValue([
      { result: 'Track 2' }
    ]);
    mockChrome.storage.local.get.mockResolvedValue({ boomboxUrls: existingUrls });
    mockChrome.storage.local.set.mockResolvedValue(undefined);

    // Get the command listener function
    await import('../background.js');
    const calls = mockChrome.commands.onCommand.addListener.mock.calls;
    const commandListener = calls[calls.length - 1][0];

    // Trigger the add-url command
    await commandListener('add-url');

    // Verify both URLs are in storage
    expect(mockChrome.storage.local.set).toHaveBeenCalledWith({
      boomboxUrls: [
        existingUrls[0],
        expect.objectContaining({
          url: 'https://app.boombox.io/track2',
          fileName: 'Track 2'
        })
      ]
    });
  });
});
