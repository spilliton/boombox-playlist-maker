// Content script for scraping file name from Boombox pages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getFileName') {
    // Try multiple selectors to find the file name on the page
    let fileName = 'Unknown File';

    // Add your specific selectors for the Boombox page structure
    // This is a common pattern - adjust based on actual page structure
    const selectors = [
      'h1',
      '.file-name',
      '.track-title',
      '[data-file-name]',
      'title'
    ];

    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        fileName = element.textContent.trim() || element.getAttribute('data-file-name');
        if (fileName) break;
      }
    }

    sendResponse({ fileName });
  }
  return true;
});
