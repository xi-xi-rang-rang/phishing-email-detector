chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "phish-analyze",
    title: "用 AI 识别这段文本是否为钓鱼邮件",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === "phish-analyze" && info.selectionText) {
    chrome.storage.local.set({ pendingText: info.selectionText }, () => {
      if (chrome.action && chrome.action.openPopup) {
        chrome.action.openPopup().catch(() => {});
      }
    });
  }
});
