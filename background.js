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
