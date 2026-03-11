# auto-iclicker Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Chrome extension that auto-detects and auto-answers iClicker polls with browser notifications.

**Architecture:** Manifest V3 Chrome extension with content script injected on `student.iclicker.com`. MutationObserver detects polls and session joins, random answer selection, browser Notification API for alerts.

**Tech Stack:** Vanilla JavaScript, Chrome Extension APIs (Manifest V3), browser Notification API

---

### Task 1: Project Scaffold — manifest.json + icon

**Files:**
- Create: `manifest.json`
- Create: `assets/icon-16.png`
- Create: `assets/icon-48.png`
- Create: `assets/icon-128.png`

**Step 1: Create manifest.json**

```json
{
  "name": "auto-iclicker",
  "version": "1.0.0",
  "description": "Automatically detects and answers iClicker polls with random answers.",
  "manifest_version": 3,
  "action": {
    "default_title": "auto-iclicker",
    "default_popup": "popup.html",
    "default_icon": {
      "16": "assets/icon-16.png",
      "48": "assets/icon-48.png",
      "128": "assets/icon-128.png"
    }
  },
  "icons": {
    "16": "assets/icon-16.png",
    "48": "assets/icon-48.png",
    "128": "assets/icon-128.png"
  },
  "permissions": ["tabs", "storage", "notifications"],
  "host_permissions": ["https://student.iclicker.com/*"],
  "content_scripts": [
    {
      "matches": ["https://student.iclicker.com/*"],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ],
  "background": {
    "service_worker": "background.js"
  }
}
```

**Step 2: Create placeholder icon files**

Generate simple colored square PNG icons at 16x16, 48x48, and 128x128 pixels. Use a bright color (e.g., green `#4CAF50`) so it's visible in the toolbar. Can use any image generation method or a simple 1x1 pixel scaled PNG.

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: project scaffold with manifest.json and icons"
```

---

### Task 2: Background Service Worker

**Files:**
- Create: `background.js`

**Step 1: Write background.js**

This file manages the toolbar icon state — enabling it on iClicker tabs, disabling on others.

```javascript
// Enable/disable extension icon based on whether the active tab is iClicker
function updateIconState(tabId, url) {
  if (url && url.includes('student.iclicker.com')) {
    chrome.action.enable(tabId);
  } else {
    chrome.action.disable(tabId);
  }
}

// When user switches tabs
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    updateIconState(tab.id, tab.url);
  } catch (e) {
    // Tab may not exist anymore
  }
});

// When a tab finishes loading
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    updateIconState(tabId, tab.url);
  }
});

// Disable by default on all tabs at install
chrome.runtime.onInstalled.addListener(() => {
  chrome.action.disable();
});
```

**Step 2: Commit**

```bash
git add background.js
git commit -m "feat: background service worker for icon state management"
```

---

### Task 3: Popup UI — HTML + CSS

**Files:**
- Create: `popup.html`
- Create: `style.css`

**Step 1: Write popup.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>auto-iclicker</h1>

    <div id="error-msg" class="error" style="display: none;">
      Open <b>student.iclicker.com</b> first.
    </div>

    <div id="controls">
      <div class="status-row">
        <span id="status-dot" class="dot stopped"></span>
        <span id="status-text">Stopped</span>
      </div>

      <button id="start-btn" class="btn btn-start">Start</button>
      <button id="stop-btn" class="btn btn-stop" style="display: none;">Stop</button>

      <div class="options">
        <label>
          <input type="checkbox" id="random" checked>
          Random answers
        </label>
        <label>
          <input type="checkbox" id="auto-join" checked>
          Auto-join session
        </label>
      </div>

      <hr>

      <button id="debug-btn" class="btn btn-debug">Debug DOM</button>
      <p class="debug-hint">Logs iClicker DOM structure to console</p>
    </div>
  </div>
  <script src="popup.js"></script>
</body>
</html>
```

**Step 2: Write style.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  width: 260px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 14px;
  color: #1a1a1a;
  background: #fff;
}

.container {
  padding: 16px;
}

h1 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}

.error {
  color: #d32f2f;
  font-size: 13px;
  padding: 8px;
  background: #ffebee;
  border-radius: 6px;
  margin-bottom: 8px;
}

.status-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.dot.stopped { background: #9e9e9e; }
.dot.running { background: #4caf50; animation: pulse 1.5s infinite; }

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.btn {
  width: 100%;
  padding: 8px 0;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  margin-bottom: 8px;
}

.btn-start { background: #4caf50; color: #fff; }
.btn-start:hover { background: #43a047; }
.btn-stop { background: #f44336; color: #fff; }
.btn-stop:hover { background: #e53935; }
.btn-debug { background: #e0e0e0; color: #333; font-size: 12px; padding: 6px 0; }
.btn-debug:hover { background: #bdbdbd; }

.options {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 8px 0;
}

.options label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  cursor: pointer;
}

hr {
  border: none;
  border-top: 1px solid #e0e0e0;
  margin: 8px 0;
}

.debug-hint {
  font-size: 11px;
  color: #999;
  text-align: center;
}
```

**Step 3: Commit**

```bash
git add popup.html style.css
git commit -m "feat: popup UI with controls and styling"
```

---

### Task 4: Popup Logic

**Files:**
- Create: `popup.js`

**Step 1: Write popup.js**

```javascript
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const randomCb = document.getElementById('random');
const autoJoinCb = document.getElementById('auto-join');
const debugBtn = document.getElementById('debug-btn');
const errorMsg = document.getElementById('error-msg');
const controls = document.getElementById('controls');

// Send message to the content script in the active iClicker tab
async function sendToContent(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  return chrome.tabs.sendMessage(tab.id, message);
}

// Check if we're on iClicker
async function checkTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !tab.url.includes('student.iclicker.com')) {
    errorMsg.style.display = 'block';
    controls.style.display = 'none';
    return false;
  }
  errorMsg.style.display = 'none';
  controls.style.display = 'block';
  return true;
}

// Update UI to reflect running/stopped state
function setRunningUI(running) {
  startBtn.style.display = running ? 'none' : 'block';
  stopBtn.style.display = running ? 'block' : 'none';
  statusDot.className = running ? 'dot running' : 'dot stopped';
  statusText.textContent = running ? 'Running' : 'Stopped';
}

// Restore persisted state on popup open
async function restoreState() {
  const data = await chrome.storage.local.get(['running', 'random', 'autoJoin']);
  setRunningUI(!!data.running);
  randomCb.checked = data.random !== false; // default true
  autoJoinCb.checked = data.autoJoin !== false; // default true
}

// --- Event Listeners ---

startBtn.addEventListener('click', async () => {
  await chrome.storage.local.set({ running: true });
  setRunningUI(true);
  sendToContent({ action: 'start' });
});

stopBtn.addEventListener('click', async () => {
  await chrome.storage.local.set({ running: false });
  setRunningUI(false);
  sendToContent({ action: 'stop' });
});

randomCb.addEventListener('change', async () => {
  await chrome.storage.local.set({ random: randomCb.checked });
  sendToContent({ action: 'setRandom', value: randomCb.checked });
});

autoJoinCb.addEventListener('change', async () => {
  await chrome.storage.local.set({ autoJoin: autoJoinCb.checked });
  sendToContent({ action: 'setAutoJoin', value: autoJoinCb.checked });
});

debugBtn.addEventListener('click', () => {
  sendToContent({ action: 'debug' });
});

// Init
checkTab().then((ok) => {
  if (ok) restoreState();
});
```

**Step 2: Commit**

```bash
git add popup.js
git commit -m "feat: popup logic with message passing and state persistence"
```

---

### Task 5: Content Script — Core Logic

**Files:**
- Create: `content.js`

This is the main file. It's the largest task.

**Step 1: Write content.js**

```javascript
(function () {
  'use strict';

  // --- State ---
  let isRunning = false;
  let useRandom = true;
  let autoJoin = true;
  let observer = null;
  let pollCheckInterval = null;

  // --- Selector Config ---
  // These are our best guesses. Use debug mode to update if they don't work.
  const SELECTORS = {
    mainWrapper: '#main-wrapper',
    joinContainer: '#join-inner-container',
    joinContainerAlt: '.course-join-container',
    joinButton: '#btnJoin',
    pollingWrapper: '.polling-page-wrapper',
    // Fallback selectors for answer buttons — try multiple patterns
    answerButtons: [
      '.btn-container button',
      '.btn-container > *',
      '[class*="answer"] button',
      '[class*="poll"] button',
      '[class*="option"] button',
      '[class*="choice"] button',
    ],
  };

  // --- Notifications ---
  function notify(title, body) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: chrome.runtime.getURL('assets/icon-128.png') });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new Notification(title, { body, icon: chrome.runtime.getURL('assets/icon-128.png') });
        }
      });
    }
  }

  // --- Answer Selection ---
  function findAnswerButtons() {
    for (const selector of SELECTORS.answerButtons) {
      const buttons = document.querySelectorAll(selector);
      if (buttons.length >= 2 && buttons.length <= 6) {
        return Array.from(buttons);
      }
    }

    // Last resort: look for a group of sibling buttons inside #main-wrapper
    const wrapper = document.querySelector(SELECTORS.mainWrapper);
    if (!wrapper) return null;

    const allButtons = wrapper.querySelectorAll('button');
    if (allButtons.length >= 2 && allButtons.length <= 6) {
      return Array.from(allButtons);
    }

    return null;
  }

  function clickRandomAnswer() {
    const buttons = findAnswerButtons();
    if (!buttons || buttons.length === 0) {
      console.log('[auto-iclicker] No answer buttons found');
      return;
    }

    const index = useRandom
      ? Math.floor(Math.random() * buttons.length)
      : 0;

    const answerLabel = String.fromCharCode(65 + index); // A, B, C, D...
    const delay = 1000 + Math.random() * 4000; // 1-5 second random delay

    console.log(`[auto-iclicker] Will click answer ${answerLabel} in ${Math.round(delay)}ms`);

    setTimeout(() => {
      buttons[index].click();
      console.log(`[auto-iclicker] Clicked answer ${answerLabel}`);
      notify('auto-iclicker', `Poll answered: ${answerLabel}`);
    }, delay);
  }

  // --- Auto-Join ---
  function tryAutoJoin() {
    if (!autoJoin) return;

    const joinBtn = document.querySelector(SELECTORS.joinButton);
    if (joinBtn) {
      // Check if the join container is visible
      const container = document.querySelector(SELECTORS.joinContainer)
        || document.querySelector(SELECTORS.joinContainerAlt);

      if (container) {
        const isVisible =
          container.style.display !== 'none'
          && container.getAttribute('aria-hidden') !== 'true'
          && container.offsetParent !== null;

        if (isVisible) {
          console.log('[auto-iclicker] Session detected, auto-joining...');
          notify('auto-iclicker', 'Session started — auto-joining');
          joinBtn.click();
        }
      }
    }
  }

  // --- Poll Detection ---
  let lastPollDetectedAt = 0;

  function onPollDetected() {
    // Debounce: ignore if we detected a poll less than 10 seconds ago
    const now = Date.now();
    if (now - lastPollDetectedAt < 10000) return;
    lastPollDetectedAt = now;

    console.log('[auto-iclicker] Poll detected!');
    notify('auto-iclicker', 'New poll detected — answering...');
    clickRandomAnswer();
  }

  function checkForPoll() {
    // Check if a polling wrapper exists
    const pollingWrapper = document.querySelector(SELECTORS.pollingWrapper);
    if (pollingWrapper) {
      onPollDetected();
      return;
    }

    // Fallback: check if answer buttons are present
    const buttons = findAnswerButtons();
    if (buttons && buttons.length >= 2) {
      onPollDetected();
    }
  }

  // --- MutationObserver ---
  function startObserver() {
    const target = document.querySelector(SELECTORS.mainWrapper) || document.body;

    observer = new MutationObserver((mutations) => {
      if (!isRunning) return;

      for (const mutation of mutations) {
        // Check added nodes for poll wrapper
        if (mutation.type === 'childList') {
          for (const node of mutation.addedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;

            // Check if this node is or contains a polling wrapper
            if (
              node.matches?.(SELECTORS.pollingWrapper)
              || node.querySelector?.(SELECTORS.pollingWrapper)
            ) {
              onPollDetected();
              return;
            }

            // Check for answer buttons appearing
            const buttons = findAnswerButtons();
            if (buttons && buttons.length >= 2) {
              onPollDetected();
              return;
            }
          }
        }

        // Check attribute changes on join container (session start)
        if (mutation.type === 'attributes') {
          const el = mutation.target;
          if (
            el.id === 'join-inner-container'
            || el.classList?.contains('course-join-container')
          ) {
            tryAutoJoin();
          }
        }
      }
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'aria-hidden'],
    });

    console.log('[auto-iclicker] MutationObserver started on', target.tagName, target.id || '');
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (pollCheckInterval) {
      clearInterval(pollCheckInterval);
      pollCheckInterval = null;
    }
    console.log('[auto-iclicker] Stopped');
  }

  // --- Start / Stop ---
  function start() {
    if (isRunning) return;
    isRunning = true;

    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    startObserver();

    // Backup: periodic check every 3 seconds in case MutationObserver misses something
    pollCheckInterval = setInterval(() => {
      if (!isRunning) return;
      tryAutoJoin();
      checkForPoll();
    }, 3000);

    // Check immediately in case a poll is already active
    tryAutoJoin();
    checkForPoll();

    console.log('[auto-iclicker] Started');
  }

  function stop() {
    isRunning = false;
    stopObserver();
    console.log('[auto-iclicker] Stopped');
  }

  // --- Debug Mode ---
  function debugDOM() {
    const wrapper = document.querySelector(SELECTORS.mainWrapper) || document.body;
    const snapshot = [];

    function walk(el, depth) {
      if (depth > 4) return; // max depth
      const info = {
        tag: el.tagName?.toLowerCase(),
        id: el.id || undefined,
        classes: el.className || undefined,
        children: el.children?.length || 0,
      };
      snapshot.push('  '.repeat(depth) + `<${info.tag}${info.id ? ' id="' + info.id + '"' : ''}${info.classes ? ' class="' + info.classes + '"' : ''}> (${info.children} children)`);

      for (const child of (el.children || [])) {
        walk(child, depth + 1);
      }
    }

    walk(wrapper, 0);
    const output = snapshot.join('\n');
    console.log('[auto-iclicker] DOM Snapshot:\n' + output);

    // Also try to copy to clipboard
    navigator.clipboard?.writeText(output).then(() => {
      console.log('[auto-iclicker] DOM snapshot copied to clipboard');
    }).catch(() => {
      console.log('[auto-iclicker] Could not copy to clipboard (focus the page and try again)');
    });

    // Log current selector matches
    console.log('[auto-iclicker] Selector test results:');
    console.log('  #main-wrapper:', !!document.querySelector('#main-wrapper'));
    console.log('  #join-inner-container:', !!document.querySelector('#join-inner-container'));
    console.log('  #btnJoin:', !!document.querySelector('#btnJoin'));
    console.log('  .polling-page-wrapper:', !!document.querySelector('.polling-page-wrapper'));
    for (const sel of SELECTORS.answerButtons) {
      const found = document.querySelectorAll(sel);
      if (found.length > 0) {
        console.log(`  ${sel}: ${found.length} elements`);
      }
    }
  }

  // --- Message Listener ---
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
      case 'start':
        start();
        break;
      case 'stop':
        stop();
        break;
      case 'setRandom':
        useRandom = message.value;
        break;
      case 'setAutoJoin':
        autoJoin = message.value;
        break;
      case 'debug':
        debugDOM();
        break;
    }
    sendResponse({ ok: true });
  });

  // --- Init: restore state from storage ---
  chrome.storage.local.get(['running', 'random', 'autoJoin'], (data) => {
    useRandom = data.random !== false;
    autoJoin = data.autoJoin !== false;
    if (data.running) {
      start();
    }
  });

  console.log('[auto-iclicker] Content script loaded on', window.location.href);
})();
```

**Step 2: Commit**

```bash
git add content.js
git commit -m "feat: content script with poll detection, auto-answer, and debug mode"
```

---

### Task 6: Generate Icons

**Files:**
- Create: `assets/icon-16.png`
- Create: `assets/icon-48.png`
- Create: `assets/icon-128.png`

**Step 1: Generate simple colored icons**

Use a canvas-based approach, ImageMagick, or any available tool to create green square icons with rounded corners at 16x16, 48x48, and 128x128. A simple green circle with a white checkmark or the letter "A" would work.

If ImageMagick is available:
```bash
convert -size 128x128 xc:transparent -fill '#4CAF50' -draw 'roundrectangle 4,4 124,124 16,16' -fill white -font Helvetica-Bold -pointsize 72 -gravity center -draw 'text 0,0 "A"' assets/icon-128.png
convert assets/icon-128.png -resize 48x48 assets/icon-48.png
convert assets/icon-128.png -resize 16x16 assets/icon-16.png
```

Or use `sips` on macOS or create minimal PNGs programmatically with a Node script.

**Step 2: Commit**

```bash
git add assets/
git commit -m "feat: extension icons"
```

---

### Task 7: README

**Files:**
- Create: `README.md`

**Step 1: Write README**

```markdown
# auto-iclicker

A Chrome extension that automatically detects and answers iClicker poll questions.

## Features

- Detects when an iClicker session starts and auto-joins
- Detects when a poll/question appears
- Sends a browser notification when a poll is detected
- Automatically submits a random answer (A/B/C/D)
- Debug mode to inspect live DOM for troubleshooting selectors
- Works in the background while you do other things

## Install

1. Clone or download this repo
2. Open `chrome://extensions` in Chrome/Brave/Edge
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the `auto-iclicker` folder
6. Navigate to `student.iclicker.com` and click the extension icon

## Usage

1. Open `student.iclicker.com` and log in to your class
2. Click the extension icon in the toolbar
3. Enable **Auto-join session** and **Random answers** (both on by default)
4. Click **Start**
5. The extension will auto-join when the instructor starts class and auto-answer polls

## Troubleshooting

If polls aren't being detected:

1. Open DevTools (F12) on the iClicker tab
2. Click **Debug DOM** in the extension popup
3. Check the console for the DOM snapshot
4. The snapshot shows the current page structure — look for elements related to polls/questions
5. Update the `SELECTORS` object in `content.js` with the correct selectors

## How It Works

- **MutationObserver** watches for DOM changes on `#main-wrapper`
- **Periodic check** every 3 seconds as a backup
- Detects polls via `.polling-page-wrapper` or answer button groups
- Auto-joins via `#btnJoin` when the join container becomes visible
- Random delay (1-5s) before clicking to appear more natural
```

**Step 2: Commit**

```bash
git add README.md
git commit -m "docs: README with install and usage instructions"
```

---

### Task 8: Manual Testing Checklist

After all files are created, test by loading the extension:

1. Go to `chrome://extensions`, enable Developer mode, load unpacked
2. Navigate to `student.iclicker.com`
3. Verify the extension icon is enabled (not grayed out)
4. Click the icon — popup should appear with Start/Stop/Debug controls
5. Click "Debug DOM" — open DevTools console, verify DOM snapshot appears
6. Click "Start" — verify console shows `[auto-iclicker] Started`
7. Click "Stop" — verify console shows `[auto-iclicker] Stopped`
8. Close and reopen popup — verify state is persisted
9. Navigate away from iClicker — verify icon is grayed out
10. When you have a live session: verify auto-join and poll detection work; use Debug DOM to fix selectors if needed
