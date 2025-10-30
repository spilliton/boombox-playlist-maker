// Background script to handle keyboard shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'add-url') {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url.includes('app.boombox.io')) {
      console.log('Not on a Boombox page');
      return;
    }

    // Get the file name from the page
    let fileName = 'Unknown File';
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const selectors = ['h1', '.file-name', '.track-title', '[data-file-name]', 'title'];
          for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
              const text = element.textContent.trim() || element.getAttribute('data-file-name');
              if (text) return text;
            }
          }
          return 'Unknown File';
        }
      });
      fileName = results[0].result;
    } catch (error) {
      console.error('Error getting file name:', error);
    }

    // Get existing URLs
    const result = await chrome.storage.local.get('boomboxUrls');
    const urls = result['boomboxUrls'] || [];

    // Add new entry
    urls.push({
      url: tab.url,
      fileName: fileName,
      timestamp: new Date().toISOString()
    });

    // Save to storage
    await chrome.storage.local.set({ 'boomboxUrls': urls });
  }
});
