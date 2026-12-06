const SAVED_BUILDS_KEY = 'nrb-saved-builds';
const CURRENT_BUILD_KEY = 'nrb-current-build-id';
let currentBuildId = null;

function buildCurrentState() {
  return {
    selectedChars: [...selectedChars],
    selectedDiscs: [...selectedDiscs],
    discCopies: {...discCopies},
    noteCounts: {...noteCounts},
    emblemStats: {...emblemStats},
    emblemStatGroups: {...emblemStatGroups},
    potLevels: {...potLevels},
    potTags: JSON.parse(JSON.stringify(potTags)),
    priorityMap: {...priorityMap},
    potOrder: JSON.parse(JSON.stringify(potOrder)),
    canvasNotes: (canvasNotes || []).map(n => ({...n})),
    currentTitle: currentTitle,
    currentThemeName: currentThemeName,
    charHeadVariants: {...charHeadVariants}
  };
}

function showToast(msg) {
  const el = document.createElement('div');
  el.textContent = msg;
  Object.assign(el.style, {
    position:'fixed', bottom:'24px', left:'50%', transform:'translateX(-50%)',
    background:'#2a4a2a', border:'1px solid #3a6a3a', color:'#aca',
    padding:'8px 20px', borderRadius:'4px', fontSize:'13px',
    fontFamily:'inherit', zIndex:'100000', opacity:'0',
    transition:'opacity 0.2s', pointerEvents:'none'
  });
  document.body.appendChild(el);
  requestAnimationFrame(() => el.style.opacity = '1');
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 200);
  }, 1500);
}

function showErrorToast(msg) {
  const el = document.createElement('div');
  el.textContent = msg;
  Object.assign(el.style, {
    position:'fixed', bottom:'24px', left:'50%', transform:'translateX(-50%)',
    background:'#4a1a1a', border:'1px solid #6a2a2a', color:'#e8a0a0',
    padding:'8px 20px', borderRadius:'4px', fontSize:'13px',
    fontFamily:'inherit', zIndex:'100000', opacity:'0',
    transition:'opacity 0.2s', pointerEvents:'none'
  });
  document.body.appendChild(el);
  requestAnimationFrame(() => el.style.opacity = '1');
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 200);
  }, 1500);
}

function showConfirmModal(msg, onConfirm) {
  let backdrop = document.querySelector('.load-build-backdrop');
  if (backdrop) return;
  backdrop = document.createElement('div');
  backdrop.className = 'load-build-backdrop';
  backdrop.style.zIndex = '10001';
  backdrop.onclick = e => { if (e.target === backdrop) backdrop.remove(); };
  backdrop.innerHTML = `<div class="load-build-modal" onclick="event.stopPropagation()">
    <h2>Warning</h2>
    <div style="padding:20px;color:#e8a0a0;font-size:13px;line-height:1.5;">${msg}</div>
    <div style="display:flex;gap:8px;justify-content:flex-end;padding:0 20px 20px;">
      <button class="confirm-cancel-btn" style="background:#222;border:1px solid #444;color:#aaa;padding:6px 16px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;">Cancel</button>
      <button class="confirm-proceed-btn" style="background:#4a1a1a;border:1px solid #6a2a2a;color:#e8a0a0;padding:6px 16px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;">Proceed</button>
    </div>
  </div>`;
  document.body.appendChild(backdrop);
  backdrop.querySelector('.confirm-cancel-btn').onclick = () => backdrop.remove();
  backdrop.querySelector('.confirm-proceed-btn').onclick = () => {
    backdrop.remove();
    onConfirm();
  };
}

function showSaveBuildModal(defaultName, onSave) {
  let backdrop = document.querySelector('.save-build-backdrop');
  if (backdrop) return;
  backdrop = document.createElement('div');
  backdrop.className = 'load-build-backdrop save-build-backdrop';
  backdrop.onclick = e => { if (e.target === backdrop) backdrop.remove(); };
  backdrop.innerHTML = `<div class="save-build-modal" onclick="event.stopPropagation()">
    <h2>Save Build</h2>
    <div style="padding:16px 20px;">
      <input type="text" id="saveBuildName" value="${escHtml(defaultName)}" placeholder="Build name..." style="width:100%;background:#111;border:1px solid #333;color:#ccc;padding:8px 10px;border-radius:3px;font-size:13px;font-family:inherit;outline:none;box-sizing:border-box;">
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;">
        <button class="save-build-cancel" style="background:#222;border:1px solid #444;color:#aaa;padding:6px 16px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;">Cancel</button>
        <button class="save-build-confirm" style="background:#2a4a2a;border:1px solid #3a6a3a;color:#aca;padding:6px 16px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;">Save</button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(backdrop);

  const input = backdrop.querySelector('#saveBuildName');
  input.focus();
  input.select();

  backdrop.querySelector('.save-build-cancel').onclick = () => backdrop.remove();
  backdrop.querySelector('.save-build-confirm').onclick = () => {
    const name = input.value.trim() || defaultName;
    backdrop.remove();
    onSave(name);
  };
}

function saveBuildCurrent() {
  const chars = selectedChars.filter(c => c);
  if (!chars.length) { alert('Select at least one character first.'); return; }

  const loadedId = currentBuildId || Number(localStorage.getItem(CURRENT_BUILD_KEY));
  const builds = JSON.parse(localStorage.getItem(SAVED_BUILDS_KEY) || '[]');
  const existing = builds.find(b => b.id === loadedId);

  if (!existing) {
    saveBuildAs();
    return;
  }

  existing.timestamp = Date.now();
  existing.chars = [...selectedChars];
  existing.url = buildRecordUrl().replace('png=', 'r=');
  existing.state = buildCurrentState();
  localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(builds));
  updatePotSaveButton();
  showToast('Saved');
}

function saveBuildAs() {
  const chars = selectedChars.filter(c => c);
  if (!chars.length) { alert('Select at least one character first.'); return; }

  const defaultName = currentTitle || '';
  showSaveBuildModal(defaultName, (name) => {
    const builds = JSON.parse(localStorage.getItem(SAVED_BUILDS_KEY) || '[]');
    const build = {
      id: Date.now(),
      title: name,
      timestamp: Date.now(),
      chars: [...selectedChars],
      url: buildRecordUrl().replace('png=', 'r='),
      state: buildCurrentState()
    };
    builds.push(build);
    localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(builds));
    currentBuildId = build.id;
    localStorage.setItem(CURRENT_BUILD_KEY, currentBuildId);
    updatePotSaveButton();
  });
}

function updatePotSaveButton() {
  const btn = document.getElementById('potSaveBtn');
  if (!btn) return;
  const loadedId = currentBuildId || Number(localStorage.getItem(CURRENT_BUILD_KEY));
  const builds = JSON.parse(localStorage.getItem(SAVED_BUILDS_KEY) || '[]');
  const existing = builds.find(b => b.id === loadedId);
  btn.textContent = existing ? `Save '${existing.title}'` : 'Save';
}

function ensureLoadCachedTeamButton() {
  if (typeof pendingCachedState === 'undefined' || !pendingCachedState) return;
  const saveBtn = document.getElementById('potSaveBtn');
  if (!saveBtn || !saveBtn.parentElement) return;
  if (document.getElementById('loadCachedTeamBtn')) return;
  const wrap = document.createElement('span');
  wrap.className = 'cached-team-wrap';
  wrap.id = 'loadCachedTeamWrap';
  const btn = document.createElement('button');
  btn.className = 'import-btn cached-team-btn';
  btn.id = 'loadCachedTeamBtn';
  btn.textContent = 'load cached team';
  btn.title = 'Restore the team cached from your last visit';
  btn.onclick = () => loadCachedTeam();
  const x = document.createElement('span');
  x.className = 'cached-team-remove';
  x.textContent = '✕';
  x.title = 'Discard cached team';
  x.onclick = (e) => { e.stopPropagation(); dismissLoadCachedTeamButton(true); };
  wrap.appendChild(btn);
  wrap.appendChild(x);
  saveBtn.parentElement.insertBefore(wrap, saveBtn);
}

function hideLoadCachedTeamButton() {
  document.getElementById('loadCachedTeamWrap')?.remove();
}

function dismissLoadCachedTeamButton(discardStored) {
  try {
    if (typeof pendingCachedState !== 'undefined') pendingCachedState = null;
  } catch (e) {}
  hideLoadCachedTeamButton();
  if (discardStored) {
    try { localStorage.removeItem(CACHED_TEAM_KEY); } catch (e) {}
    try { localStorage.removeItem('nebulaBuildState'); } catch (e) {}
  }
  // Keep the potentials section hidden when empty and there is no offer left.
  if (typeof selectedChars !== 'undefined' && !selectedChars.filter(c => c).length) {
    document.getElementById('potSection').style.display = 'none';
  }
}

function loadCachedTeam() {
  if (typeof pendingCachedState === 'undefined' || !pendingCachedState) return;
  const extras = pendingCachedState;
  pendingCachedState = null;
  try { localStorage.removeItem(CACHED_TEAM_KEY); } catch (e) {}
  clearCanvasNotes();
  applyBuildState(extras);
  currentTitle = extras.currentTitle || '';
  try { localStorage.setItem('nrb-title', currentTitle); } catch (e) {}
  const titleInput = document.getElementById('recordTitle');
  if (titleInput) titleInput.value = currentTitle;
  if (extras.currentThemeName) {
    currentThemeName = extras.currentThemeName;
    try { localStorage.setItem('nrb-theme', currentThemeName); } catch (e) {}
    if (typeof populateThemeSelect === 'function') populateThemeSelect();
  }
  hideLoadCachedTeamButton();
  refreshCharBadges();
  renderDiscOutput();
  renderDiscs();
  updateDiscOutputText();
  updateNotes();
  selectedChars.filter(c => c).forEach(cId => computeEmblemBonuses(cId));
  updatePotentials();
  generate();
  saveState();
}

function maybeAutoDismissCachedTeamButton() {
  if (typeof pendingCachedState === 'undefined' || !pendingCachedState) return;
  if (!document.getElementById('loadCachedTeamBtn')) return;
  const chars = (typeof selectedChars !== 'undefined' ? selectedChars : []).filter(c => c);
  if (chars.length < 3) return;
  // User built a fresh full team: the old cache is obsolete.
  try { pendingCachedState = null; } catch (e) {}
  try { localStorage.removeItem(CACHED_TEAM_KEY); } catch (e) {}
  hideLoadCachedTeamButton();
}

function showLoadBuildPopup() {
  let backdrop = document.querySelector('.load-build-backdrop');
  if (backdrop) return;
  const builds = JSON.parse(localStorage.getItem(SAVED_BUILDS_KEY) || '[]');
  backdrop = document.createElement('div');
  backdrop.className = 'load-build-backdrop';
  backdrop.onclick = e => { if (e.target === backdrop) backdrop.remove(); };
  const modal = document.createElement('div');
  modal.className = 'load-build-modal';
  let html = '<h2>Saved Builds</h2>';
  if (!builds.length) {
    html += '<div class="load-build-empty">No saved builds yet.</div>';
  } else {
    const sorted = [...builds].sort((a, b) => {
      const aName = (charJson[a.chars[0]]?.name || '').toLowerCase();
      const bName = (charJson[b.chars[0]]?.name || '').toLowerCase();
      if (aName < bName) return -1;
      if (aName > bName) return 1;
      return b.timestamp - a.timestamp;
    });
    for (const build of sorted) {
      const buildVariants = build.state?.charHeadVariants || {};
      const icons = build.chars.filter(c => c).map(id => {
        const v = buildVariants[String(id)] || '02';
        return `<img src="${headXXLUrl(id, v)}" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${FALLBACK_HEAD_XXL_URL}'}" alt="" loading="lazy">`;
      }).join('');
      const time = new Date(build.timestamp).toLocaleString();
      html += `<div class="load-build-entry" data-id="${build.id}">
        <div class="load-build-entry-icons">${icons || '<span style="color:#555;font-size:11px;">—</span>'}</div>
        <div class="load-build-entry-info">
          <div class="load-build-entry-title">${escHtml(build.title)}</div>
          <div class="load-build-entry-time">${escHtml(time)}</div>
        </div>
        <button class="load-build-entry-del" data-del="${build.id}" title="Delete">&times;</button>
      </div>`;
    }
  }
  modal.innerHTML = html;
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  modal.querySelectorAll('.load-build-entry').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('.load-build-entry-del')) return;
      const id = Number(el.dataset.id);
      const build = builds.find(b => b.id === id);
      if (!build) return;
      backdrop.remove();
      const extras = build.state;
      clearCanvasNotes();
      if (extras.selectedChars) selectedChars = extras.selectedChars;
      if (extras.selectedDiscs) selectedDiscs = extras.selectedDiscs;
      if (extras.discCopies) discCopies = extras.discCopies;
      if (extras.noteCounts) noteCounts = extras.noteCounts;
      if (extras.emblemStats) emblemStats = extras.emblemStats;
      if (extras.emblemStatGroups) emblemStatGroups = extras.emblemStatGroups;
      if (extras.potLevels) potLevels = extras.potLevels;
      if (extras.potTags) potTags = extras.potTags; else potTags = {};
      if (extras.priorityMap) priorityMap = extras.priorityMap;
      if (extras.potOrder) potOrder = extras.potOrder;
      if (extras.canvasNotes) canvasNotes = extras.canvasNotes;
      if (extras.charHeadVariants) charHeadVariants = extras.charHeadVariants;
      currentTitle = extras.currentTitle || '';
      localStorage.setItem('nrb-title', currentTitle);
      const titleInput = document.getElementById('recordTitle');
      if (titleInput) titleInput.value = currentTitle;
      currentThemeName = extras.currentThemeName || 'dark';
      localStorage.setItem('nrb-theme', currentThemeName);
      populateThemeSelect();
      refreshCharBadges();
      renderDiscOutput();
      renderDiscs();
      updateDiscOutputText();
      updateNotes();
      selectedChars.filter(c => c).forEach(cId => computeEmblemBonuses(cId));
      updatePotentials();
      generate();
      currentBuildId = build.id;
      if (currentBuildId) localStorage.setItem(CURRENT_BUILD_KEY, currentBuildId);
      updatePotSaveButton();
      renderRecordImage(packPotentials());
    });
  });
  modal.querySelectorAll('.load-build-entry-del').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const id = Number(btn.dataset.del);
      const filtered = builds.filter(b => b.id !== id);
      localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(filtered));
      backdrop.remove();
      showLoadBuildPopup();
    });
  });
}

function applyPendingPrios() {
  if (!pendingPrios.length) return;
  const chars = selectedChars.filter(c => c);
  const cfgMap = buildCfgMap(chars);
  chars.forEach((charId, slot) => {
    const cfg = cfgMap[charId];
    if (!cfg || !pendingPrios[slot]) return;
    const allIds = [...(cfg.MasterSpecificPotentialIds||[]), ...(cfg.MasterNormalPotentialIds||[]),
                     ...(cfg.AssistSpecificPotentialIds||[]), ...(cfg.AssistNormalPotentialIds||[]),
                     ...(cfg.CommonPotentialIds||[])];
    allIds.forEach(fullId => {
      const shortId = String(fullId).slice(-2);
      const prio = pendingPrios[slot][shortId];
      if (prio) priorityMap[fullId] = prio;
    });
  });
  pendingPrios = [];
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function preloadAllDiscImages() {
  if (discImagesPreloaded) return;
  if (typeof VANILLA_MODE !== 'undefined' && VANILLA_MODE) return;
  const ids = Object.keys(discData);
  for (const id of ids) {
    const img = new Image();
    discImg(img, id);
  }
  discImagesPreloaded = true;
}

function clearDiscs() {
  selectedDiscs = ["212005", "211006", "211005", null, null, null];
  discCopies = {};
  renderDiscs();
  renderDiscOutput();
  updateNotes();
  saveState();
  generate();
}

function clearPotentials() {
  potLevels = {};
  potTags = {};
  potOrder = {};
  currentBuildId = null;
  localStorage.removeItem(CURRENT_BUILD_KEY);
  updatePotSaveButton();
  saveState();
  updatePotentials();
  generate();
}

function clearEmblems(cId) {
  for (const key of Object.keys(emblemStats)) {
    if (key.startsWith(cId + '_')) { emblemStats[key] = ''; emblemStatGroups[key] = ''; }
  }
  computeEmblemBonuses(cId);
  saveState();
  updatePotentials();
  generate();
}

function clearNotes(resetNotesCount) {
  noteCounts = {};
  saveState();
  updateNotes(resetNotesCount);
  generate();
}

function clearCharacters() {
  selectedChars = [];
  potOrder = {};
  currentBuildId = null;
  localStorage.removeItem(CURRENT_BUILD_KEY);
  updatePotSaveButton();
  saveState();
  refreshCharBadges();
  updatePotentials();
  updateNotes();
  generate();
}

function setupSectionFold() {
  const KEY = 'nrb-folded-sections';
  document.querySelectorAll('.section').forEach(sec => {
    const span = sec.querySelector('h2 span');
    if (!span) return;
    span.classList.add('sec-title');
    // Title-only hitbox like the disc/emblem sub-menus: only the title text
    // (not the full header row) folds the section.
    span.addEventListener('click', () => {
      const folded = sec.classList.toggle('folded');
      if (!sec.id) return;
      let foldedList = [];
      try { foldedList = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e) {}
      const idx = foldedList.indexOf(sec.id);
      if (folded && idx === -1) foldedList.push(sec.id);
      if (!folded && idx !== -1) foldedList.splice(idx, 1);
      localStorage.setItem(KEY, JSON.stringify(foldedList));
    });
  });
  try {
    JSON.parse(localStorage.getItem(KEY) || '[]').forEach(key => {
      const sec = document.getElementById(key);
      if (sec) sec.classList.add('folded');
    });
  } catch(e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  setupSectionFold();
  const hoverBtn = document.getElementById('charHoverBtn');
  if (hoverBtn && !charHoverEnabled) hoverBtn.classList.add('off');
  const inp = document.getElementById('importInput');
  if (inp) {
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') importPotentials(); });
    inp.addEventListener('paste', () => { setTimeout(importPotentials, 0); });
  }
  document.getElementById('copyOutputBtn')?.addEventListener('click', copyOutputText);
  document.getElementById('copyAllOutputBtn')?.addEventListener('click', copyAllOutputs);

  document.getElementById('output')?.addEventListener('click', () => {
    const out = document.getElementById('output');
    const txt = out?.textContent;
    if (!txt || txt === '—') return;
    navigator.clipboard.writeText(txt.replace(/\r?\n/g, '\r\n')).then(() => {
      showToast('Copied');
    }).catch(() => {});
  });

  const playerIdInput = document.getElementById('playerIdInput');
  if (playerIdInput) {
    playerIdInput.addEventListener('input', () => {
      playerId = playerIdInput.value;
      saveState();
      generate();
    });
  }
});

async function init() {
  try {
    [charData, discData, charJson] = await Promise.all([
      fetchJSON('data/characterid.json'),
      fetchJSON('data/disc.json'),
      fetchJSON('data/character.json'),
    ]);
    potDescMap = buildPotDescMap();

    const urlParams = new URLSearchParams(window.location.search.replace(/\+/g, '%2B'));
    const png = urlParams.get('png') ?? urlParams.get('record-png');
    const prioStr = urlParams.get('p') ?? urlParams.get('priorities');
    const tagsParam = urlParams.get('l') ?? urlParams.get('levels');
    if (prioStr) {
      const slotStrs = prioStr.split('_');
      const keys = ['core', 'high', 'medium', 'low', 'optional'];
      slotStrs.forEach((slotStr, slot) => {
        const groups = slotStr.split('-');
        const map = {};
        groups.forEach((part, i) => {
          if (i >= keys.length) return;
          (part || '').split(/[.,]/).filter(Boolean).forEach(id => {
            map[id.trim()] = keys[i];
          });
        });
        if (Object.keys(map).length) pendingPrios[slot] = map;
      });
    }

    if (png) {
      previewMode = true;
      const orderParam = urlParams.get('o') ?? urlParams.get('order');
      const bonusData = urlParams.get('b') ?? urlParams.get('bonus-data');
      let editUrl = window.location.protocol + '//' + window.location.host + window.location.pathname + '?r=' + encodeURIComponent(png) + (prioStr ? '&p=' + encodeURIComponent(prioStr) : '') + (bonusData ? '&b=' + encodeURIComponent(bonusData) : '');
      if (tagsParam) editUrl += '&l=' + encodeURIComponent(tagsParam);
      if (typeof EMBLEM_PARAM_RAW !== 'undefined' && EMBLEM_PARAM_RAW) editUrl += '&e=' + encodeURIComponent(EMBLEM_PARAM_RAW);
      if (typeof MELODY_NOTES_PARAM_RAW !== 'undefined' && MELODY_NOTES_PARAM_RAW) editUrl += '&m=' + encodeURIComponent(MELODY_NOTES_PARAM_RAW);
      const themeParam = urlParams.get('h') ?? urlParams.get('theme');
      if (themeParam) editUrl += '&h=' + encodeURIComponent(themeParam);
      if (orderParam) editUrl += '&o=' + encodeURIComponent(orderParam);
      const titleParam = urlParams.get('t') ?? urlParams.get('title');
      if (titleParam) editUrl += '&t=' + encodeURIComponent(titleParam);
      const notesParam = urlParams.get('n') ?? urlParams.get('notes');
      if (notesParam) editUrl += '&n=' + encodeURIComponent(notesParam);
      const variantParam = urlParams.get('v') ?? urlParams.get('variants');
      if (variantParam) editUrl += '&v=' + encodeURIComponent(variantParam);
      currentTitle = '';
      currentThemeName = 'dark';
      clearCanvasNotes();
      const titleP = urlParams.get('t') ?? urlParams.get('title');
      if (titleP) setRecordTitle(titleP);
      const themeP = urlParams.get('h') ?? urlParams.get('theme');
      const resolvedTheme = resolveThemeName(themeP);
      if (resolvedTheme) currentThemeName = resolvedTheme;
      document.getElementById('importInput').value = png;
      importPotentials(true);
      applyBonusUnitsData(bonusData);
      applyPendingPrios();
      if (orderParam) resolveOrderFromParam(orderParam);
      if (variantParam) parseHeadVariantsParam(variantParam);
      if (tagsParam) parsePotTagsParam(tagsParam);
      if (notesParam && typeof decodeCanvasNotesFromParam === 'function') {
        decodeCanvasNotesFromParam(notesParam);
      }
      const svgString = renderRecordImage(png, { returnSVG: true });
      try {
        const { pngBlob, svgString: inlinedSvgString } = await svgToPngBlob(svgString);
        _lastRecordPngBlob = pngBlob;
        const pngUrl = URL.createObjectURL(pngBlob);
        document.getElementById('recordImageContent').innerHTML = inlinedSvgString;
        const cover = document.getElementById('preloadCover');
        if (cover) cover.innerHTML = `<div id="pngToolbar" style="position:fixed;top:0;left:0;right:0;height:40px;background:#1a1a1a;border-bottom:1px solid #333;display:flex;align-items:center;padding:0 16px;gap:8px;z-index:10;">
  <input class="png-input" type="text" readonly value="${png.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}" style="width:260px;background:#111;border:1px solid #333;color:#aaa;padding:4px 8px;border-radius:3px;font-size:13px;font-family:monospace;outline:none;">
  <button class="png-copy" onclick="var i=this.previousElementSibling;navigator.clipboard.writeText(i.value).then(()=>{showToast('Copied')}).catch(()=>{showToast('Copy failed')})" style="background:#222;border:1px solid #444;color:#aaa;padding:4px 12px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;letter-spacing:1px;white-space:nowrap;transition:background 0.1s;" onmouseover="this.style.background='#2e2e2e';this.style.color='#ccc'" onmouseout="this.style.background='#222';this.style.color='#aaa'">Copy Preset Code</button>
  <a class="png-edit" href="${editUrl}" style="background:#222;border:1px solid #444;color:#aaa;padding:4px 12px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;letter-spacing:1px;text-decoration:none;white-space:nowrap;transition:background 0.1s;" onmouseover="this.style.background='#2e2e2e';this.style.color='#ccc'" onmouseout="this.style.background='#222';this.style.color='#aaa'">Edit</a>
  <button class="png-copy" onclick="copyRecordPNG()" style="background:#222;border:1px solid #444;color:#aaa;padding:4px 12px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;letter-spacing:1px;white-space:nowrap;transition:background 0.1s;" onmouseover="this.style.background='#2e2e2e';this.style.color='#ccc'" onmouseout="this.style.background='#222';this.style.color='#aaa'">Copy PNG</button>
  <a class="png-download" href="${pngUrl}" download="record.png" style="background:#222;border:1px solid #444;color:#aaa;padding:4px 12px;border-radius:3px;cursor:pointer;font-size:12px;font-family:inherit;letter-spacing:1px;text-decoration:none;white-space:nowrap;transition:background 0.1s;" onmouseover="this.style.background='#2e2e2e';this.style.color='#ccc'" onmouseout="this.style.background='#222';this.style.color='#aaa'">Download</a>
</div>
<div id="pngImageWrap" style="position:relative;display:inline-flex;margin:48px auto 0;"><img id="recordPngImage" src="${pngUrl}" style="display:block;max-width:90vw;max-height:calc(100vh - 100px);"></div>`;
        const pngImg = document.getElementById('recordPngImage');
        if (pngImg) {
          if (pngImg.complete) {
            enablePngHover(pngImg);
          } else {
            pngImg.onload = () => enablePngHover(pngImg);
          }
        }
      } catch (e) {
        const cover = document.getElementById('preloadCover');
        if (cover) cover.innerHTML = '<p style="color:red">PNG generation failed</p>';
      }
      return;
    }

    const cover = document.getElementById('preloadCover');
    if (cover) cover.remove();

    loadState();
    currentBuildId = Number(localStorage.getItem(CURRENT_BUILD_KEY)) || null;
    updatePotSaveButton();
    const playerIdInput = document.getElementById('playerIdInput');
    if (playerIdInput) playerIdInput.value = playerId;
    await renderChars();
    renderDiscs();
    renderDiscOutput();
    updateNotes();
    refreshCharBadges();
    updatePotentials();
    generate();
    ensureLoadCachedTeamButton();
  } catch(e) {
    document.getElementById('charGrid').innerHTML = `<span class="err">Error loading data: ${e.message}</span>`;
  }
  try {
    if (typeof VANILLA_MODE === 'undefined' || !VANILLA_MODE) {
      [emblemAttrData, itemData] = await Promise.all([
        fetchJSON('data/CharGemAttrValue.json'),
        fetchJSON('data/Item.json'),
      ]);
    }
  } catch(e) { console.warn('Could not load emblem attr data', e); }

  try {
    if (typeof VANILLA_MODE === 'undefined' || !VANILLA_MODE) {
      const charGemAttrGroups = await fetchJSON('https://raw.githubusercontent.com/Melledy/Nebula/main/src/main/resources/defs/CharGemAttrGroups.json');
      for (const group of charGemAttrGroups) {
        let slot = null;
        const id = group.Id;
        if (id >= 1 && id <= 4) slot = 1;
        else if ((id >= 5 && id <= 8) || id === 11) slot = 2;
        else if ((id >= 9 && id <= 10) || id === 12) slot = 3;
        if (slot && Array.isArray(group.AttrTypes))
          for (const typeId of group.AttrTypes)
            typeIdToSlot[typeId] = slot;
      }
    }
  } catch(e) { console.warn('Could not load CharGemAttrGroups', e); }

  selectedChars.filter(c => c).forEach(cId => computeEmblemBonuses(cId));
  updatePotentials();
  generate();

  preloadAllDiscImages();

  checkRecordImageParam();

  // `?e=` is the Log Viewer's emblem handoff, read once on load after the
  // record code (which sets the team) has been applied.
  if (typeof parseEmblemParam === 'function' && parseEmblemParam(EMBLEM_PARAM_RAW)) {
    selectedChars.filter(c => c).forEach(cId => computeEmblemBonuses(cId));
    updatePotentials();
    generate();
    if (typeof refreshCharBadges === 'function') refreshCharBadges();
  }

  // `?m=` is the Log Viewer's melody/sub-note handoff, same one-shot rule as `?e=`.
  if (typeof parseMelodyNotesParam === 'function' && (typeof VANILLA_MODE === 'undefined' || !VANILLA_MODE)
      && parseMelodyNotesParam(MELODY_NOTES_PARAM_RAW)) {
    updateNotes();
    generate();
  }

  const extrasJson = sessionStorage.getItem('nrb-load-extras');
  if (extrasJson) {
    sessionStorage.removeItem('nrb-load-extras');
    try {
      const extras = JSON.parse(extrasJson);
      clearCanvasNotes();
      if (extras.selectedChars) selectedChars = extras.selectedChars;
      if (extras.selectedDiscs) selectedDiscs = extras.selectedDiscs;
      if (extras.discCopies) discCopies = extras.discCopies;
      if (extras.noteCounts) noteCounts = extras.noteCounts;
      if (extras.emblemStats) emblemStats = extras.emblemStats;
      if (extras.emblemStatGroups) emblemStatGroups = extras.emblemStatGroups;
      if (extras.potLevels) potLevels = extras.potLevels;
      if (extras.potTags) potTags = extras.potTags; else potTags = {};
      if (extras.priorityMap) priorityMap = extras.priorityMap;
      if (extras.potOrder) potOrder = extras.potOrder;
      if (extras.canvasNotes) canvasNotes = extras.canvasNotes;
      if (extras.charHeadVariants) charHeadVariants = extras.charHeadVariants;
      renderDiscOutput();
      renderDiscs();
      updateDiscOutputText();
      updateNotes();
      selectedChars.filter(c => c).forEach(cId => computeEmblemBonuses(cId));
      updatePotentials();
      applyPendingPrios();
      generate();
      currentBuildId = extras.buildId || null;
      if (currentBuildId) localStorage.setItem(CURRENT_BUILD_KEY, currentBuildId);
      updatePotSaveButton();
    } catch(e) { console.warn('Failed to restore extras:', e); }
  }
}

init();

document.addEventListener('click', (e) => {
  const tt = document.querySelector('.pot-tooltip');
  if (tt && tt.style.display !== 'none' && !e.target.closest('.pot-item img, [data-id], #recordPngImage')) {
    tt.style.display = 'none';
  }
  const dt = document.querySelector('.disc-tooltip');
  if (dt && dt.style.display !== 'none' && !e.target.closest('.disc-sel-card, .disc-thumb, [data-id], #recordPngImage')) {
    dt.style.display = 'none';
  }
  const ct = document.querySelector('.char-tooltip');
  if (ct && ct.style.display !== 'none' && !e.target.closest('.char-card, [data-id], #recordPngImage')) {
    ct.style.display = 'none';
  }
  const nt = document.querySelector('.note-tooltip');
  if (nt && nt.style.display !== 'none' && !e.target.closest('.note-item img, [data-id], #recordPngImage')) {
    nt.style.display = 'none';
  }
  const vm = document.querySelector('.head-variant-menu');
  if (vm && !e.target.closest('.head-variant-menu, .char-head-click')) {
    vm.remove();
  }
});

document.addEventListener('touchmove', () => {
  const tt = document.querySelector('.pot-tooltip');
  if (tt) tt.style.display = 'none';
  const dt = document.querySelector('.disc-tooltip');
  if (dt) dt.style.display = 'none';
  const ct = document.querySelector('.char-tooltip');
  if (ct) ct.style.display = 'none';
  const nt = document.querySelector('.note-tooltip');
  if (nt) nt.style.display = 'none';
}, { passive: true });

// Fixed-position tooltips detach from their card while the page scrolls.
window.addEventListener('scroll', () => { hideCharTooltip(); if (typeof hideNoteTooltip === 'function') hideNoteTooltip(); }, { passive: true, capture: true });
