import {linkedFigure} from './source.js';
import {validateState} from './session.js';

const $ = id => document.getElementById(id);
const viewer = $('viewer');
const idleNotice = $('notice').textContent;
let tabId, mode, selection, stateReply;

async function active() {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
  tabId = tab?.id;
  const key = 'capture:' + tabId;
  const data = await chrome.storage.session.get(key);
  if (tabId === tab?.id) render(data[key]);
}

function render(value) {
  const source = value?.source;
  const nextMode = linkedFigure(source);
  const nextSelection = nextMode && tabId + ':' + source.imageUrl;
  if (nextSelection && selection === nextSelection) return;
  selection = nextSelection;
  mode = nextMode;
  document.body.classList.remove('expanded');
  $('expand').textContent = 'Expand';
  $('expand').setAttribute('aria-pressed', 'false');
  $('source-card').hidden = $('experience').hidden = !mode;
  if (!mode) {
    viewer.removeAttribute('src');
    $('notice').textContent = value?.error || (source || value?.unsupported ? 'No prepared study is available for this figure. Select Figure 1 to explore the arm.' : idleNotice);
    return;
  }
  $('notice').textContent = 'Linked to Figure 1';
  $('source-image').src = source.imageUrl;
  $('source-image').alt = $('source-title').textContent = source.caption || 'Figure 1';
  $('source-link').href = source.pageUrl;
  viewer.src = 'explorer.html?mode=' + mode + '&embed=1';
}

addEventListener('message', event => {
  if (event.source !== viewer.contentWindow || event.origin !== location.origin || event.data?.type !== 'ik-state') return;
  if (stateReply) stateReply(event.data.state);
});
$('popout').onclick = async () => {
  const study = mode;
  const selected = selection;
  $('popout').disabled = true;
  try {
    const state = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('The study is still loading. Try again.')), 1500);
      stateReply = snapshot => { clearTimeout(timeout); resolve(snapshot); };
      viewer.contentWindow.postMessage({type: 'ik-state-request'}, location.origin);
    });
    if (selected !== selection) return;
    const hash = encodeURIComponent(JSON.stringify(validateState(state, true)));
    const url = chrome.runtime.getURL('explorer.html') + '?mode=' + study + '#state=' + hash;
    await chrome.windows.create({url, type: 'popup', width: 1440, height: 1000});
  } catch (error) {
    if (selected === selection) $('notice').textContent = error.message;
  } finally {
    stateReply = null;
    $('popout').disabled = false;
  }
};
function syncLayout() {
  if (mode) viewer.contentWindow?.postMessage({type: 'ik-layout', compact: !document.body.classList.contains('expanded')}, location.origin);
}
viewer.addEventListener('load', syncLayout);
$('expand').onclick = () => {
  const expanded = document.body.classList.toggle('expanded');
  $('expand').textContent = expanded ? 'Collapse' : 'Expand';
  $('expand').setAttribute('aria-pressed', expanded);
  syncLayout();
};
addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('expanded')) $('expand').click();
});
chrome.storage.onChanged.addListener((changes, area) => {
  const change = changes['capture:' + tabId];
  if (area === 'session' && change) render(change.newValue);
});
chrome.tabs.onActivated.addListener(active);
active().catch(error => { $('notice').textContent = error.message; });
