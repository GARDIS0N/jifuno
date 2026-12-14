/**
 * Jifuno Command Center — Manifest V3 Background Service Worker
 *
 * Configures Chrome Side Panel behavior so clicking the toolbar action icon
 * opens the Command Center directly in the browser Side Panel.
 */

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {
      // Ignore if browser version does not support setPanelBehavior
    });
  }
});

chrome.runtime.onStartup.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
});
