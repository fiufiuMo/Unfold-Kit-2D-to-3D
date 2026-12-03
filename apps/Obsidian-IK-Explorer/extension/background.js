import {linkedFigure} from './source.js';

const save = (tabId, value) => chrome.storage.session.set({['capture:' + tabId]: value});
function showSelection(tabId, source) {
  return save(tabId, linkedFigure(source) ? {source} : {unsupported: true});
}
function openPanel(tabId) {
  chrome.sidePanel.open({tabId}).catch(error => save(tabId, {error: error.message}));
}

chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({
  id: 'explore-image', title: 'Explore in 3D', contexts: ['image']
}));
chrome.action.onClicked.addListener(tab => {
  openPanel(tab.id);
  chrome.scripting.executeScript({target: {tabId: tab.id}, files: ['capture.js']})
    .then(() => chrome.scripting.executeScript({target: {tabId: tab.id}, func: () => globalThis.ikPick()}))
    .catch(() => save(tab.id, {error: 'Image selection is unavailable on this page.'}));
});
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'explore-image') return;
  openPanel(tab.id);
  showSelection(tab.id, {pageUrl: info.pageUrl, imageUrl: info.srcUrl});
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'select-image' || !sender.tab) return;
  openPanel(sender.tab.id);
  showSelection(sender.tab.id, {
    pageUrl: message.pageUrl, imageUrl: message.imageUrl,
    caption: String(message.caption || '').slice(0, 4000)
  }).then(() => reply({ok: true}), () => reply({ok: false}));
  return true;
});
