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

// Disable by default on all tabs at install, then enable for any existing iClicker tabs
chrome.runtime.onInstalled.addListener(async () => {
  chrome.action.disable();
  try {
    const tabs = await chrome.tabs.query({ url: 'https://student.iclicker.com/*' });
    for (const tab of tabs) {
      chrome.action.enable(tab.id);
    }
  } catch (e) {
    // Ignore errors querying tabs
  }
});

// Handle notification requests from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'notify') {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon-128.png',
      title: message.title || 'auto-iclicker',
      message: message.body || '',
    });
    sendResponse({ ok: true });
  }
  return true;
});
