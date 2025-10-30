// Storage key for the URL list
const STORAGE_KEY = 'boomboxUrls';

// Helper: Get stored URLs
async function getStoredUrls() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || [];
}

// Helper: Save URLs to storage
async function saveUrls(urls) {
  await chrome.storage.local.set({ [STORAGE_KEY]: urls });
}

// Helper: Show "Copied!" feedback on a button
function showCopiedFeedback(buttonId) {
  const btn = document.getElementById(buttonId);
  const originalText = btn.textContent;
  btn.textContent = 'Copied!';
  setTimeout(() => {
    btn.textContent = originalText;
  }, 2000);
}

// Helper: Get file name from tab
async function getFileNameFromTab(tab) {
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
    return results[0].result;
  } catch (error) {
    console.error('Error getting file name:', error);
    return 'Unknown File';
  }
}

// Handler: Add current page
async function handleAddUrl() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab.url.includes('app.boombox.io')) {
    alert('This extension only works on app.boombox.io pages');
    return;
  }

  const fileName = await getFileNameFromTab(tab);
  const urls = await getStoredUrls();

  urls.push({
    url: tab.url,
    fileName: fileName,
    timestamp: new Date().toISOString()
  });

  await saveUrls(urls);
  await updateDisplay();
}

// Handler: Copy as TSV
async function handleCopyTsv() {
  const urls = await getStoredUrls();

  if (urls.length === 0) {
    alert('No URLs to copy');
    return;
  }

  const tsv = urls.map(item => `${item.fileName}\t${item.url}`).join('\n');
  await navigator.clipboard.writeText(tsv);
  showCopiedFeedback('copyBtn');
}

// Handler: Copy for Google Sheets
async function handleCopySheets() {
  const urls = await getStoredUrls();

  if (urls.length === 0) {
    alert('No URLs to copy');
    return;
  }

  const html = `<table><tbody>${urls.map(item =>
    `<tr><td><a href="${item.url}">${item.fileName}</a></td></tr>`
  ).join('')}</tbody></table>`;

  await navigator.clipboard.write([
    new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' })
    })
  ]);
  showCopiedFeedback('copySheetsBtn');
}

// Handler: Clear all URLs
async function handleClearAll() {
  if (confirm('Are you sure you want to clear all URLs?')) {
    await saveUrls([]);
    await updateDisplay();
  }
}

// Update the display with current URLs
async function updateDisplay() {
  const urls = await getStoredUrls();

  // Update count
  document.getElementById('count').textContent = urls.length;

  // Update list
  const listDiv = document.getElementById('urlList');
  if (urls.length === 0) {
    listDiv.innerHTML = '<div class="url-item">No URLs tracked yet</div>';
  } else {
    listDiv.innerHTML = urls.map(item => `
      <div class="url-item">
        <strong>${item.fileName}</strong>
        <a href="${item.url}" target="_blank">${item.url}</a>
      </div>
    `).join('');
  }

  // Disable copy buttons if no URLs
  document.getElementById('copyBtn').disabled = urls.length === 0;
  document.getElementById('copySheetsBtn').disabled = urls.length === 0;
}

// Button configuration
const BUTTON_CONFIG = [
  { id: 'addBtn', handler: handleAddUrl },
  { id: 'copyBtn', handler: handleCopyTsv },
  { id: 'copySheetsBtn', handler: handleCopySheets },
  { id: 'clearBtn', handler: handleClearAll }
];

// Initialize the popup
document.addEventListener('DOMContentLoaded', async () => {
  await updateDisplay();

  // Attach button handlers
  BUTTON_CONFIG.forEach(({ id, handler }) => {
    document.getElementById(id).addEventListener('click', handler);
  });
});

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getStoredUrls,
    saveUrls,
    showCopiedFeedback,
    getFileNameFromTab,
    handleAddUrl,
    handleCopyTsv,
    handleCopySheets,
    handleClearAll,
    updateDisplay,
    BUTTON_CONFIG
  };
}
