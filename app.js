// --- 0. PROXY CONFIGURATION ---
const PROXY_URL = "https://bujjus-brews-proxy.nishanthpravasthi-3c8.workers.dev";

// --- 1. INITIALIZATION ---
window.onload = () => {
    const savedUser = localStorage.getItem('bujjuUser');
    if (savedUser) {
        const userStatus = document.getElementById('user-status');
        const displayUsername = document.getElementById('display-username');
        if (userStatus) userStatus.innerText = `✅ ID Active: ${savedUser}`;
        if (displayUsername) displayUsername.innerText = savedUser;
    }

    const keyStatus = document.getElementById('key-status');
    if (keyStatus) {
        keyStatus.innerText = "✅ Cloud Proxy Connected (No User Key Needed)";
        keyStatus.style.color = "var(--accent-cyan)";
    }

    renderHistory();
    renderFeed();
};

// --- 2. NAVIGATION ---
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    const targetPage = document.getElementById(pageId);
    if (targetPage) targetPage.classList.add('active');
}

// --- 3. AUTHENTICATION ---
function saveUser() {
    const userInput = document.getElementById('user-name-input');
    const user = userInput ? userInput.value.trim() : "";
    if (!user) return alert("Please enter a username!");
    localStorage.setItem('bujjuUser', user);
    location.reload();
}

function resetUser() {
    if (confirm("Reset your User ID? This will log you out.")) {
        localStorage.removeItem('bujjuUser');
        location.reload();
    }
}

// Optional helper if the Engine Settings Save Key button is clicked
function saveApiKey() {
    const keyInput = document.getElementById('api-key-input');
    const status = document.getElementById('key-status');
    if (status) {
        status.innerText = "✅ Using Server Proxy (Key managed on Cloudflare)";
        status.style.color = "var(--accent-cyan)";
    }
    if (keyInput) keyInput.value = "";
}

// --- 4. CORE AI COMMUNICATION (VIA CLOUDFLARE WORKER) ---
async function fetchFromAI(prompt, buttonId, originalBtnText) {
    const btn = document.getElementById(buttonId);
    if (!btn) return "System Error: Button not found.";

    btn.innerText = "Processing...";
    btn.disabled = true;

    try {
        const response = await fetch(PROXY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt })
        });

        const data = await response.json();
        btn.innerText = originalBtnText;
        btn.disabled = false;

        if (data.error) {
            console.error("API Error Response:", data.error);
            return `API Error: ${data.error.message}`;
        }

        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            return "System Error: Empty response received from AI model.";
        }
        return text;
    } catch (error) {
        console.error("System Fetch Error:", error);
        btn.innerText = originalBtnText;
        btn.disabled = false;
        return `System Error: ${error.message}`;
    }
}

// --- 5. AI RECIPE SYNTHESIS ---
async function generateAI() {
    const ingredientsEl = document.getElementById('ai-ingredients');
    const output = document.getElementById('ai-output');
    const ingredients = ingredientsEl ? ingredientsEl.value.trim() : "";
    if (!ingredients) return alert("Please enter some ingredients!");

    const prompt = `Act as a realistic master chef. Create a practical, delicious recipe using primarily these ingredients: ${ingredients}. Format the response clearly with a Title, Ingredients list, and Step-by-Step Instructions.`;
    output.innerText = "Synthesizing recipe...";

    const result = await fetchFromAI(prompt, 'btn-generate', 'Synthesize');
    output.innerText = result;

    if (!result.startsWith("API Error:") && !result.startsWith("System Error:")) {
        let recipeHistory = JSON.parse(localStorage.getItem('bujjuHistory')) || [];
        recipeHistory.unshift({
            ingredients: ingredients,
            recipe: result,
            date: new Date().toLocaleString()
        });
        localStorage.setItem('bujjuHistory', JSON.stringify(recipeHistory));
        renderHistory();
    }

    const btnDownload = document.getElementById('btn-download');
    const btnShop = document.getElementById('btn-shop');
    if (btnDownload) btnDownload.style.display = 'inline-flex';
    if (btnShop) btnShop.style.display = 'inline-flex';
}

// --- 6. EXTRACTION TOOLS ---
function downloadCurrentRecipe() {
    const outputEl = document.getElementById('ai-output');
    const content = outputEl ? outputEl.innerText : "";
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `Bujjus_Brews_Log_${timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function extractShoppingList() {
    const recipeText = document.getElementById('ai-output').innerText;
    const listDisplay = document.getElementById('shopping-list-display');
    const listContainer = document.getElementById('shopping-items');
    if (!listDisplay || !listContainer) return;

    let ingredientsPart = recipeText;
    const lowerText = recipeText.toLowerCase();
    if (lowerText.includes("ingredients:") && lowerText.includes("instructions:")) {
        ingredientsPart = recipeText.substring(
            lowerText.indexOf("ingredients:") + 12,
            lowerText.indexOf("instructions:")
        );
    }

    const items = ingredientsPart.split('\n').filter(line => line.trim().length > 3);
    listContainer.innerHTML = '';

    items.forEach(item => {
        const li = document.createElement('li');
        li.style.padding = "8px 0";
        li.style.borderBottom = "1px solid rgba(255,255,255,0.1)";
        li.innerHTML = `<input type="checkbox" style="width: auto; margin-right: 10px;"> ${item.trim().replace(/^[-*•]/, '')}`;
        listContainer.appendChild(li);
    });

    listDisplay.style.display = 'block';
}

// --- 7. SYNTHESIS HISTORY ---
function renderHistory() {
    const historyList = document.getElementById('history-list');
    if (!historyList) return;

    const recipeHistory = JSON.parse(localStorage.getItem('bujjuHistory')) || [];
    historyList.innerHTML = '';

    if (recipeHistory.length === 0) {
        historyList.innerHTML = '<p class="terminal-text">No synthesis history found.</p>';
        return;
    }

    recipeHistory.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <h3 style="color: var(--accent-gold);">Log #${recipeHistory.length - index}</h3>
            <p><small>Ingredients: ${item.ingredients}</small></p>
            <div class="terminal-text" style="font-size: 0.9rem; margin-top: 10px;">${item.recipe.substring(0, 120)}...</div>
        `;
        historyList.appendChild(div);
    });
}

// --- 8. ALGORITHMIC SCALER ---
async function scaleRecipe() {
    const name = document.getElementById('recipe-name').value.trim();
    const base = document.getElementById('base-servings').value.trim();
    const baseIng = document.getElementById('base-ingredients').value.trim();
    const target = document.getElementById('target-servings').value.trim();
    const output = document.getElementById('scale-output');

    if (!name || !base || !baseIng || !target) return alert("Please fill out all fields!");

    const prompt = `Act as a precise culinary mathematician. I have a practical recipe called "${name}". The original recipe makes ${base} servings and uses these ingredients: ${baseIng}. I need to scale this to make ${target} servings. Calculate the new realistic ingredient amounts. Return ONLY the new list of ingredients and their exact scaled measurements.`;
    output.innerText = "Executing scaling algorithms...";
    output.innerText = await fetchFromAI(prompt, 'btn-scale', 'Execute Scaling');
}

// --- 9. COMMUNITY BROADCAST ---
const defaultPosts = [{
    title: "Classic Grape Wine Test",
    author: "Bujju",
    desc: "My first batch! Fermenting nicely right now. Scaled up to 5 liters perfectly using the AI scaler.",
    date: new Date().toLocaleDateString()
}];

function postDish() {
    const posts = JSON.parse(localStorage.getItem('bujjuFeed')) || defaultPosts;
    const username = localStorage.getItem('bujjuUser') || "Guest";
    const titleEl = document.getElementById('post-title');
    const descEl = document.getElementById('post-desc');
    const title = titleEl ? titleEl.value.trim() : "";
    const desc = descEl ? descEl.value.trim() : "";

    if (!title || !desc) return alert("Please fill out all transmission fields!");

    posts.unshift({ title, author: username, desc, date: new Date().toLocaleDateString() });
    localStorage.setItem('bujjuFeed', JSON.stringify(posts));

    if (titleEl) titleEl.value = '';
    if (descEl) descEl.value = '';
    renderFeed();
}

function renderFeed() {
    const feed = document.getElementById('feed');
    if (!feed) return;

    const posts = JSON.parse(localStorage.getItem('bujjuFeed')) || defaultPosts;
    feed.innerHTML = '';
    posts.forEach(post => {
        const div = document.createElement('div');
        div.className = 'feed-item';
        div.innerHTML = `<h3>${post.title}</h3><p><small>User_ID: <strong>${post.author}</strong> | Timestamp: ${post.date}</small></p><p>${post.desc}</p>`;
        feed.appendChild(div);
    });
}
