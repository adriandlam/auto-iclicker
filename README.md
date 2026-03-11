# auto-iclicker

A Chrome extension that automatically detects and answers iClicker poll questions.

## Features

- Detects when an iClicker session starts and auto-joins
- Detects when a poll/question appears
- Sends a desktop notification when a poll is detected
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
3. Check the console for the DOM snapshot — it shows the current page structure
4. Look for elements related to polls/questions/answers
5. Update the `SELECTORS` object at the top of `content.js` with the correct selectors
6. Reload the extension from `chrome://extensions`

## How It Works

- **MutationObserver** watches for DOM changes on `#main-wrapper`
- **Periodic check** every 3 seconds as a backup
- Detects polls via `.polling-page-wrapper` or answer button groups
- Auto-joins via `#btnJoin` when the join container becomes visible
- Random delay (1-5s) before clicking to appear more natural
- Desktop notifications via `chrome.notifications` API
