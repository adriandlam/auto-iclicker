# auto-iclicker — Design Document

## Problem

iClicker attendance requires manually clicking answers during class. If you're doing other work, you can miss polls. The old `byeClicker` extension no longer works (likely due to DOM/API changes on `student.iclicker.com`).

## Solution

A Chrome extension that:
1. Detects when an iClicker session starts and auto-joins
2. Detects when a poll/question appears
3. Sends a browser notification
4. Automatically submits a random answer
5. Includes a debug mode to inspect the live DOM for selector updates

## Architecture

Chrome Extension (Manifest V3) — content script injected on `student.iclicker.com`.

```
auto-iclicker/
├── manifest.json       # MV3 config, permissions, content script registration
├── background.js       # Service worker: toolbar icon state management
├── content.js          # Core: poll detection, auto-answer, notifications
├── popup.html          # Popup UI with controls
├── popup.js            # Popup logic, messaging to content script
├── style.css           # Popup styling
└── assets/
    └── icon.png        # Extension icon (16/48/128)
```

## Key Decisions

### Poll Detection Strategy

**MutationObserver on `#main-wrapper`** with subtree observation. Uses a cascade of selectors:

1. **Primary:** `.polling-page-wrapper` (confirmed from byeClicker analysis)
2. **Fallback:** Elements with classes containing `poll`, `question`, or `activity` that contain button groups
3. **Fallback:** Any new set of 3-5 sibling buttons appearing in the main content area

Since we're building blind (no live session to inspect), the debug mode lets us quickly identify correct selectors during a real session.

### Auto-Join Detection

Watch for `#join-inner-container` becoming visible. Confirmed from live DOM:
- `.course-join-container.expanded` with `aria-hidden="false"`
- `#btnJoin` button still exists

Click `#btnJoin` when detected and auto-join is enabled.

### Answer Selection

Pure random: `Math.floor(Math.random() * buttons.length)` — no API peeking. Simpler and less likely to break.

Add a 1-5 second random delay before clicking to appear more human.

### Notifications

Browser `Notification` API (requested on first use):
- "Session started — auto-joining"
- "Poll detected — answered [B]"
- "Session ended"

### Debug/Inspect Mode

Popup button triggers content script to:
1. Snapshot `#main-wrapper` DOM structure (tag, id, classes for each element, 3 levels deep)
2. Log to console
3. Copy summary to clipboard

### State Persistence

`chrome.storage.local` for: running status, random toggle, auto-join toggle.

## URL Matching

Content script matches: `https://student.iclicker.com/*`

## Known Risks

1. **Selectors may be wrong** — mitigated by debug mode and fallback cascade
2. **iClicker may use Shadow DOM** — unlikely for Angular, but would require `shadowRoot` traversal
3. **MutationObserver may miss changes** — mitigated by also running a periodic DOM check every 3 seconds as a backup
