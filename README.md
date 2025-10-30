# Boombox Playlist Maker

Chrome extension to track Boombox URLs and export as TSV.

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

## Development

### Install Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right corner)
3. Click "Load unpacked"
4. Select this project directory

### Reload Extension in Chrome

After making changes to the code:

1. Go to `chrome://extensions/`
2. Find "Boombox Playlist Maker"
3. Click the reload icon (🔄) on the extension card

**Tip**: For faster reloads, you can also use the keyboard shortcut `Cmd+R` (Mac) or `Ctrl+R` (Windows/Linux) while on the `chrome://extensions/` page with the extension selected.

### Debug in Chrome

#### Debug Popup

1. Click the extension icon to open the popup
2. Right-click anywhere in the popup
3. Select "Inspect" to open DevTools

#### Debug Content Script

1. Navigate to `https://app.boombox.io/*`
2. Open DevTools (`Cmd+Option+I` on Mac, `F12` or `Ctrl+Shift+I` on Windows/Linux)
3. Go to the Console tab
4. Content script logs will appear here

#### Debug Background/Service Worker (if added)

1. Go to `chrome://extensions/`
2. Find "Boombox Playlist Maker"
3. Click "Inspect views: service worker" (appears when background script is active)

## Testing

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm test:watch
```

Run tests with UI:
```bash
npm test:ui
```

## Project Structure

- `manifest.json` - Extension configuration
- `popup.html` - Extension popup UI
- `popup.js` - Popup logic
- `content.js` - Content script for app.boombox.io
- `vitest.config.js` - Test configuration
