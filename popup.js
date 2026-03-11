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
  try {
    return await chrome.tabs.sendMessage(tab.id, message);
  } catch (e) {
    console.warn('[auto-iclicker] Could not reach content script:', e.message);
  }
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
