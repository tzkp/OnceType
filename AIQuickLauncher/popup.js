document.addEventListener('DOMContentLoaded', () => {
    const queryInput = document.getElementById('query');
    const chkPerplexity = document.getElementById('chk-perplexity');
    const chkChatgpt = document.getElementById('chk-chatgpt');
    const btnSend = document.getElementById('btn-send');
    const statusDiv = document.getElementById('status');

    // Load saved settings
    chrome.storage.local.get(['perplexity', 'chatgpt'], (result) => {
        chkPerplexity.checked = result.perplexity !== false; // Default true if undefined
        chkChatgpt.checked = result.chatgpt !== false;       // Default true if undefined
    });

    // Save settings on change
    const saveSettings = () => {
        chrome.storage.local.set({
            perplexity: chkPerplexity.checked,
            chatgpt: chkChatgpt.checked
        });
    };

    chkPerplexity.addEventListener('change', saveSettings);
    chkChatgpt.addEventListener('change', saveSettings);

    btnSend.addEventListener('click', async () => {
        const query = queryInput.value.trim();
        if (!query) {
            statusDiv.textContent = "Please enter a query.";
            return;
        }

        saveSettings();
        statusDiv.textContent = "Sending...";

        if (chkPerplexity.checked) {
            await handlePerplexity(query);
        }
        if (chkChatgpt.checked) {
            await handleChatGPT(query);
        }

        window.close(); // Close popup after sending
    });

    // Handle Enter key to send (Ctrl+Enter or just Enter if user prefers, currently just button)
    // Adding Ctrl+Enter support
    queryInput.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            btnSend.click();
        }
    });
});

async function handlePerplexity(query) {
    const searchUrl = `https://www.perplexity.ai/search?q=${encodeURIComponent(query)}`;
    
    // Check for existing tab
    const tabs = await chrome.tabs.query({ url: "*://www.perplexity.ai/*" });
    
    if (tabs.length > 0) {
        // Update existing tab
        await chrome.tabs.update(tabs[0].id, { url: searchUrl, active: true });
    } else {
        // Create new tab
        await chrome.tabs.create({ url: searchUrl });
    }
}

async function handleChatGPT(query) {
    const tabs = await chrome.tabs.query({ url: "*://chatgpt.com/*" });
    
    if (tabs.length > 0) {
        // Inject into existing tab
        const tabId = tabs[0].id;
        await chrome.tabs.update(tabId, { active: true });
        
        // Execute script
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: (text) => {
                const textarea = document.querySelector('#prompt-textarea');
                if (textarea) {
                    textarea.value = text;
                    // Trigger input event to resize/notify React
                    textarea.dispatchEvent(new Event('input', { bubbles: true }));
                    
                    // Allow UI update then click send
                    setTimeout(() => {
                        const sendBtn = document.querySelector('button[data-testid="send-button"]');
                        if (sendBtn) {
                            sendBtn.click();
                        }
                    }, 100);
                }
            },
            args: [query]
        });
    } else {
        // Create new tab - Cannot easily inject message without background listener, so just open
        // Trying to put query in hash might work if we controlled the page, but here just open.
        await chrome.tabs.create({ url: "https://chatgpt.com/" });
    }
}
