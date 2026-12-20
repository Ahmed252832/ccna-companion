(() => {
  const originalOpen = window.open.bind(window);
  let overlay = null;

  function closeVideo() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    document.removeEventListener('keydown', onEscape);
  }

  function onEscape(event) { if (event.key === 'Escape') closeVideo(); }

  function showVideo(url, id) {
    closeVideo();
    overlay = document.createElement('div');
    overlay.className = 'web-video-overlay';
    overlay.setAttribute('role', 'presentation');
    const dialog = document.createElement('section');
    dialog.className = 'web-video-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', document.documentElement.lang === 'bn' ? 'টপিকের ভিডিও' : 'Topic video');
    const bar = document.createElement('div');
    bar.className = 'web-video-bar';
    const heading = document.createElement('h2');
    heading.textContent = document.documentElement.lang === 'bn' ? 'টপিকের ভিডিও' : 'Topic video';
    const close = document.createElement('button');
    close.className = 'plain';
    close.textContent = document.documentElement.lang === 'bn' ? 'বন্ধ করো' : 'Close';
    close.addEventListener('click', closeVideo);
    bar.append(heading, close);
    const frame = document.createElement('iframe');
    frame.className = 'web-video-frame';
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
    frame.title = heading.textContent;
    frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.allowFullscreen = true;
    const fallback = document.createElement('a');
    fallback.className = 'web-video-fallback';
    fallback.href = url;
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';
    fallback.textContent = document.documentElement.lang === 'bn' ? 'ভিডিও না চললে YouTube-এ খোলো' : 'If playback fails, open on YouTube';
    fallback.addEventListener('click', () => { closeVideo(); pauseWhenLeaving(); });
    dialog.append(bar, frame, fallback);
    overlay.appendChild(dialog);
    overlay.addEventListener('click', event => { if (event.target === overlay) closeVideo(); });
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onEscape);
    close.focus();
  }

  window.open = (url, target, features) => {
    try {
      const parsed = new URL(url, location.href);
      const id = parsed.searchParams.get('v');
      if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(parsed.hostname)
          && parsed.pathname === '/watch' && /^[A-Za-z0-9_-]{11}$/.test(id || '')) {
        // "Where videos play → YouTube": open youtube.com (or the YouTube app on phones) so Premium applies.
        if (typeof state !== 'undefined' && state.videosInYouTubeApp) { pauseWhenLeaving(); return originalOpen(parsed.href, '_blank', 'noopener'); }
        showVideo(parsed.href, id);
        return null;
      }
    } catch (error) {}
    return originalOpen(url, target, features);
  };

  function pauseWhenLeaving() {
    if (typeof state === 'undefined' || !state.ready || !state.timer?.startedAt) return;
    settleTimer();
    save();
    window.StudyBridge?.flush?.();
    if (!document.hidden) render();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseWhenLeaving(); });
  window.addEventListener('pagehide', pauseWhenLeaving);
  window.addEventListener('blur', () => { if (!overlay) pauseWhenLeaving(); });

  function addBackupControls() {
    const form = document.getElementById('settings-form');
    if (!form || document.getElementById('web-backup')) return;
    const section = document.createElement('section');
    section.id = 'web-backup';
    const host = form.closest && form.closest('.set-sec');
    section.className = host ? 'set-sub' : 'card';
    section.innerHTML = state.lang === 'bn'
      ? '<h2>প্রগ্রেসের ব্যাকআপ</h2><p class="subtle">অন্য ওয়েব ঠিকানায় বা ব্রাউজারে পড়া চালিয়ে যেতে ব্যাকআপ নামাও, তারপর সেখানে ইমপোর্ট করো।</p><div class="row wrap"><button class="plain" type="button" id="web-export">ব্যাকআপ নামাও</button><button class="plain" type="button" id="web-import">ব্যাকআপ ইমপোর্ট করো</button></div><input id="web-import-file" type="file" accept=".json,application/json" hidden>'
      : '<h2>Progress backup</h2><p class="subtle">Download a backup to continue studying on another web address or browser, then import it there.</p><div class="row wrap"><button class="plain" type="button" id="web-export">Download backup</button><button class="plain" type="button" id="web-import">Import backup</button></div><input id="web-import-file" type="file" accept=".json,application/json" hidden>';
    if (host) { const h2 = section.querySelector('h2'); if (h2) h2.outerHTML = `<h3>${h2.textContent}</h3>`; host.querySelector('.set-body').appendChild(section); }
    else form.parentElement.insertAdjacentElement('afterend', section);
  }

  function addWebReminderNote() {
    const form = document.getElementById('settings-form') || document.getElementById('setup-form');
    const heading = form?.querySelector?.('h3');
    if (!heading || document.getElementById('web-reminder-note')) return;
    const note = document.createElement('p');
    note.id = 'web-reminder-note';
    note.className = 'subtle';
    note.textContent = state.lang === 'bn'
      ? 'ওয়েব সংস্করণে এই রিমাইন্ডারগুলো নোটিফিকেশন পাঠায় না। ফোনে নোটিফিকেশন পেতে Android অ্যাপ ব্যবহার করো।'
      : 'The web version does not send these reminder notifications. Use the Android app for phone notifications.';
    heading.insertAdjacentElement('afterend', note);
  }

  // Offline support: cache the app so it opens without internet (progress still syncs when back online).
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  const appRender = render;
  render = function () { appRender(); addBackupControls(); addWebReminderNote(); };
  addBackupControls();
  addWebReminderNote();

  document.addEventListener('click', event => {
    if (event.target.id === 'web-export') {
      settleTimer();
      save();
      render();
      const backup = {format: 'ccna-companion-backup', version: 1, exportedAt: new Date().toISOString(), state};
      const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'}));
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `ccna-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
    if (event.target.id === 'web-import') document.getElementById('web-import-file').click();
  });
  document.addEventListener('change', async event => {
    if (event.target.id !== 'web-import-file') return;
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup.format !== 'ccna-companion-backup' || backup.version !== 1 || !backup.state || typeof backup.state !== 'object' || Array.isArray(backup.state)) throw new Error('invalid backup');
      const prompt = state.lang === 'bn' ? 'এখানকার বর্তমান প্রগ্রেসের জায়গায় ব্যাকআপের প্রগ্রেস আনবে?' : 'Replace this browser’s current progress with the backup?';
      const restore = () => {
        if (window.StudyBridge?.accountStatus && JSON.parse(window.StudyBridge.accountStatus()).signedIn) window.StudyBridge.saveState(JSON.stringify(backup.state));
        else localStorage.setItem('ccna-state', JSON.stringify(backup.state));
        location.reload();
      };
      if (window.askConfirm) window.askConfirm(prompt, restore, {danger: true});
      else if (confirm(prompt)) restore();
    } catch (error) {
      window.alert(state.lang === 'bn' ? 'ব্যাকআপ ফাইলটি পড়া যায়নি।' : 'Could not read this backup file.');
    } finally { event.target.value = ''; }
  });
})();
