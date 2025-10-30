// Storage key for the URL list
const STORAGE_KEY = 'boomboxUrls';

// Initialize the popup
document.addEventListener('DOMContentLoaded', async () => {
  await updateDisplay();

  // Add current page button
  document.getElementById('addBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url.includes('app.boombox.io')) {
      alert('This extension only works on app.boombox.io pages');
      return;
    }

    // Get the file name from the page using scripting API
    let fileName = 'Unknown File';
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Try multiple selectors to find the file name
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
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const urls = result[STORAGE_KEY] || [];

    // Add new entry
    urls.push({
      url: tab.url,
      fileName: fileName,
      timestamp: new Date().toISOString()
    });

    // Save to storage
    await chrome.storage.local.set({ [STORAGE_KEY]: urls });
    await updateDisplay();
  });

  // Copy as TSV button
  document.getElementById('copyBtn').addEventListener('click', async () => {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const urls = result[STORAGE_KEY] || [];

    if (urls.length === 0) {
      alert('No URLs to copy');
      return;
    }

    // Create TSV format: File Name [TAB] URL
    const tsv = urls.map(item => `${item.fileName}\t${item.url}`).join('\n');

    // Copy to clipboard
    await navigator.clipboard.writeText(tsv);

    // Show feedback
    const btn = document.getElementById('copyBtn');
    const originalText = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = originalText;
    }, 2000);
  });

  // Copy for Google Sheets button
  document.getElementById('copySheetsBtn').addEventListener('click', async () => {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const urls = result[STORAGE_KEY] || [];

    if (urls.length === 0) {
      alert('No URLs to copy');
      return;
    }

    // Create HTML table with hyperlinks
    const html = `<table><tbody>${urls.map(item =>
      `<tr><td><a href="${item.url}">${item.fileName}</a></td></tr>`
    ).join('')}</tbody></table>`;

    // Copy as HTML to clipboard
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' })
      })
    ]);

    // Show feedback
    const btn = document.getElementById('copySheetsBtn');
    const originalText = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = originalText;
    }, 2000);
  });

  // Clear all button
  document.getElementById('clearBtn').addEventListener('click', async () => {
    if (confirm('Are you sure you want to clear all URLs?')) {
      await chrome.storage.local.set({ [STORAGE_KEY]: [] });
      await updateDisplay();
    }
  });
});

// Update the display with current URLs
async function updateDisplay() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const urls = result[STORAGE_KEY] || [];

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
