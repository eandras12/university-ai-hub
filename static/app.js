// Modellek betöltése induláskor
document.addEventListener("DOMContentLoaded", loadModels);

async function loadModels() {
    try {
        const response = await fetch('/api/models');
        const data = await response.json();
        
        const listDiv = document.getElementById('models-list');
        const selectBox = document.getElementById('model-select');
        listDiv.innerHTML = '';
        selectBox.innerHTML = '';

        if (data.models && data.models.length > 0) {
            data.models.forEach(model => {
                // Lista elem
                const sizeGB = (model.size / (1024 * 1024 * 1024)).toFixed(1);
                listDiv.innerHTML += `
                    <div class="model-item">
                        <div class="model-name">${model.name}</div>
                        <div class="model-details">${sizeGB} GB</div>
                    </div>
                `;
                // Legördülő elem
                selectBox.innerHTML += `<option value="${model.name}">${model.name}</option>`;
            });
        } else {
            listDiv.innerHTML = 'Nincs elérhető modell az Ollamában.';
        }
    } catch (e) {
        console.error("Hiba a modellek betöltésekor:", e);
    }
}
let currentActiveKey = "";
let revokedCount = 0;

async function generateKey() {
    try {
        const response = await fetch('/api/generate_key');
        const data = await response.json();
        
        currentActiveKey = data.api_key;
        document.getElementById('new-api-key').innerText = currentActiveKey;
        document.getElementById('api-key-input').value = currentActiveKey;
        
        document.getElementById('key-display').classList.remove('hidden');
        document.getElementById('active-key-section').classList.remove('hidden');
        
        // Csonkítva jelenítjük meg (pl: hub_12345... aktív)
        document.getElementById('active-key-text').innerHTML = `${currentActiveKey.substring(0, 10)}... &middot; <span style="color: green;">aktív</span>`;
    } catch (e) {
        console.error("Hiba a kulcs generálásakor.");
    }
}

async function revokeKey() {
    if (!currentActiveKey) return;
    
    await fetch('/api/revoke_key', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${currentActiveKey}` }
    });

    // Hozzáadjuk a listához
    const ul = document.getElementById('revoked-list');
    ul.innerHTML += `<li>${currentActiveKey.substring(0, 10)}... (visszavonva)</li>`;
    revokedCount++;
    document.getElementById('revoked-count').innerText = revokedCount;
    
    // Eltüntetjük az aktívak közül
    document.getElementById('active-key-section').classList.add('hidden');
    document.getElementById('key-display').classList.add('hidden');
    document.getElementById('api-key-input').value = "";
    currentActiveKey = "";
}

async function sendRequest() {
    const model = document.getElementById('model-select').value;
    const apiKey = document.getElementById('api-key-input').value;
    const prompt = document.getElementById('prompt-input').value;
    const btn = document.getElementById('send-btn');
    const responseBox = document.getElementById('response-output');
    const statsDisplay = document.getElementById('stats-display');

    if (!apiKey) {
        btn.innerText = "Hiba: Nincs API kulcs!";
        btn.style.backgroundColor = "#8b3a3a";
        setTimeout(() => { btn.innerText = "Kérés küldése"; btn.style.backgroundColor = "#1a4731"; }, 2000);
        return;
    }
    if (!prompt) return;

    btn.innerText = "Gondolkodik...";
    btn.disabled = true;
    responseBox.classList.add('hidden');
    statsDisplay.innerText = "";

    try {
        const response = await fetch('/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({ model: model, messages: [{ role: "user", content: prompt }] })
        });

        const data = await response.json();

        if (response.ok) {
            responseBox.classList.remove('hidden');
            responseBox.innerText = ""; // Töröljük a dobozt
            
            // Látványos gépelési effektus
            const textToType = data.choices[0].message.content;
            let i = 0;
            function typeWriter() {
                if (i < textToType.length) {
                    responseBox.innerHTML += textToType.charAt(i);
                    i++;
                    setTimeout(typeWriter, 20); // 20ms késleltetés betűnként
                } else {
                    // Ha végzett a gépeléssel, kiírjuk a statisztikát
                    const tokens = data.usage.total_tokens;
                    const secs = (data.hub.latency_ms / 1000).toFixed(1);
                    statsDisplay.innerText = `${tokens} token, ${secs} s`;
                    document.getElementById('used-limit').innerText = data.hub.requests_today;
                    btn.innerText = "Kérés küldése";
                    btn.disabled = false;
                }
            }
            typeWriter();
            
        } else {
            btn.innerText = `Hiba: ${data.detail}`;
            btn.style.backgroundColor = "#8b3a3a";
            setTimeout(() => { btn.innerText = "Kérés küldése"; btn.style.backgroundColor = "#1a4731"; btn.disabled = false; }, 3000);
        }
    } catch (e) {
        btn.innerText = "Hálózati hiba";
        btn.disabled = false;
    }
}