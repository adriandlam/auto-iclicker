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
  // Use chrome.notifications API via background service worker
  function notify(title, body) {
    chrome.runtime.sendMessage({
      action: 'notify',
      title: title,
      body: body,
    }).catch(() => {
      // Background worker may not be ready
      console.log('[auto-iclicker] Could not send notification:', body);
    });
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

  // --- Auto-Join ---
  let hasJoined = false;
  let joinAttempts = 0;
  let joinRetryTimer = null;

  function tryAutoJoin() {
    if (!autoJoin || hasJoined) return;

    const joinBtn = document.querySelector(SELECTORS.joinButton);
    if (!joinBtn) return;

    // Check if the join container is visible
    const container = document.querySelector(SELECTORS.joinContainer)
      || document.querySelector(SELECTORS.joinContainerAlt);

    if (!container) return;

    const isVisible =
      container.style.display !== 'none'
      && container.getAttribute('aria-hidden') !== 'true'
      && container.offsetParent !== null;

    if (!isVisible) return;

    // Check if button is actually interactive (not disabled, has dimensions)
    const isReady =
      !joinBtn.disabled
      && joinBtn.offsetWidth > 0
      && joinBtn.offsetHeight > 0;

    if (!isReady) {
      // Button exists but not hydrated yet — retry with increasing delay
      if (joinAttempts < 10 && !joinRetryTimer) {
        joinAttempts++;
        const delay = joinAttempts * 500; // 500ms, 1s, 1.5s, ...
        console.log(`[auto-iclicker] Join button not ready, retrying in ${delay}ms (attempt ${joinAttempts})`);
        joinRetryTimer = setTimeout(() => {
          joinRetryTimer = null;
          tryAutoJoin();
        }, delay);
      }
      return;
    }

    hasJoined = true;
    joinAttempts = 0;
    console.log('[auto-iclicker] Session detected, auto-joining...');
    notify('auto-iclicker', 'Session started — auto-joining');
    joinBtn.click();
  }

  // --- Poll Detection ---
  let pendingAnswer = false;
  let lastAnsweredQuestion = null;

  // Get the current question identifier from the <h1> heading (e.g. "Question 1")
  function getCurrentQuestionId() {
    const headings = document.querySelectorAll('h1');
    for (const h of headings) {
      const text = h.textContent.trim();
      if (/^question\s+\d+/i.test(text)) {
        return text;
      }
    }
    return null;
  }

  function onPollDetected() {
    if (pendingAnswer) return;

    // Check if this is the same question we already answered
    const questionId = getCurrentQuestionId();
    if (questionId && questionId === lastAnsweredQuestion) {
      return; // Already answered this question
    }

    pendingAnswer = true;

    console.log(`[auto-iclicker] Poll detected! ${questionId || '(unknown question)'}`);
    notify('auto-iclicker', `New poll: ${questionId || 'answering...'}`);

    const buttons = findAnswerButtons();
    if (!buttons || buttons.length === 0) {
      console.log('[auto-iclicker] No answer buttons found');
      pendingAnswer = false;
      return;
    }

    const index = useRandom
      ? Math.floor(Math.random() * buttons.length)
      : 0;

    const answerLabel = String.fromCharCode(65 + index);
    const delay = 1000 + Math.random() * 4000;

    console.log(`[auto-iclicker] Will click answer ${answerLabel} in ${Math.round(delay)}ms`);

    setTimeout(() => {
      buttons[index].click();
      lastAnsweredQuestion = questionId;
      pendingAnswer = false;
      console.log(`[auto-iclicker] Clicked answer ${answerLabel} for ${questionId || 'poll'}`);
      notify('auto-iclicker', `Answered ${answerLabel} for ${questionId || 'poll'}`);
    }, delay);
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
    hasJoined = false;
    pendingAnswer = false;
    lastAnsweredQuestion = null;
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
        classes: el.getAttribute('class') || undefined,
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
