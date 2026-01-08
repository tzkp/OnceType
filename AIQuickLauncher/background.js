// Background script for AI Quick Launcher
// Currently just a placeholder as most logic handles in popup.js
// but needed for service worker declaration if we expand.

chrome.runtime.onInstalled.addListener(() => {
    console.log("AI Quick Launcher Installed");
});
