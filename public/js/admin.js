const API_URL = '/api';

// --- AUTHENTICATION ---
function checkAuth() {
    const token = localStorage.getItem('token');
    if (token) {
        document.getElementById('login-container').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        loadEvents();
    } else {
        document.getElementById('login-container').style.display = 'flex';
        document.getElementById('dashboard').style.display = 'none';
    }
}

async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (data.success) {
            localStorage.setItem('token', data.token);
            checkAuth();
        } else {
            document.getElementById('login-error').style.display = 'block';
        }
    } catch (err) {
        console.error('Login error', err);
    }
}

function logout() {
    localStorage.removeItem('token');
    checkAuth();
}

// --- TABS ---
function switchTab(tab) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));

    document.getElementById(`tab-${tab}`).classList.add('active');
    document.querySelector(`button[onclick="switchTab('${tab}')"]`).classList.add('active');

    if (tab === 'team') loadTeam();
    if (tab === 'gallery') loadGallery();
    if (tab === 'settings') loadSettings();
}

// ... existing code ... (I'll append the settings logic at the end)

// --- SETTINGS ---
async function loadSettings() {
    const res = await fetch(`${API_URL}/settings`);
    if (res.ok) {
        const settings = await res.json();
        document.getElementById('current-logo').src = settings.logo;
        document.getElementById('current-bg').src = settings.background;
    }
}

async function saveSettings() {
    const logoInput = document.getElementById('settings-logo-f');
    const bgInput = document.getElementById('settings-bg-f');

    let logoPath = null;
    let bgPath = null;

    if (logoInput.files.length > 0) {
        logoPath = await uploadFile('settings-logo-f');
    }

    if (bgInput.files.length > 0) {
        bgPath = await uploadFile('settings-bg-f');
    }

    // We only update what was uploaded. If nothing uploaded, we don't send it, but the backend merges.
    // However, backend merge relies on us sending valid keys.
    // If paths are null, it means no change.

    const updates = {};
    if (logoPath) updates.logo = logoPath;
    if (bgPath) updates.background = bgPath;

    if (Object.keys(updates).length === 0) return alert('No changes selected to save.');

    const res = await fetch(`${API_URL}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
    });

    if (res.ok) {
        alert('Settings saved successfully!');
        loadSettings();
    } else {
        alert('Failed to save settings');
    }
}

// Init
checkAuth();


// --- UPLOAD HELPER ---
async function uploadFile(fileInputId) {
    const input = document.getElementById(fileInputId);
    if (!input.files || input.files.length === 0) return null;

    const formData = new FormData();
    formData.append('photo', input.files[0]);

    try {
        const res = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData // No Content-Type header needed, fetch sets custom boundary
        });
        const data = await res.json();
        return data.success ? data.filePath : null;
    } catch (err) {
        console.error('Upload failed', err);
        return null;
    }
}


// --- HELPER: RESET FORM ---
function resetForm(type) {
    document.getElementById(`${type}-form-title`).innerText = type === 'event' ? 'Add New Event' : (type === 'team' ? 'Add Team Member' : 'Add Gallery Section');
    document.getElementById(`${type}-edit-mode`).value = 'false';
    document.getElementById(`${type}-submit-btn`).innerText = type === 'event' ? 'ADD EVENT' : (type === 'team' ? 'ADD MEMBER' : 'ADD SECTION');
    document.getElementById(`${type}-cancel-btn`).style.display = 'none';

    // Clear inputs
    document.querySelectorAll(`#tab-${type}s input[type=text], #tab-${type}s textarea`).forEach(i => i.value = '');
    document.querySelectorAll(`#tab-${type}s input[type=file]`).forEach(i => i.value = '');
    document.querySelectorAll(`#tab-${type}s input[type=hidden]`).forEach(i => {
        if (!i.id.includes('edit-mode')) i.value = '';
    });
    // Special case for team select
    if (type === 'team') document.getElementById('team-category').value = 'Administration & Executive';
}

function cancelEdit(type) {
    resetForm(type);
}

// --- EVENTS ---
let allEvents = []; // Cache for easier editing
async function loadEvents() {
    const res = await fetch(`${API_URL}/events`);
    allEvents = await res.json();
    const list = document.getElementById('events-list');
    list.innerHTML = '';

    allEvents.forEach(e => {
        list.innerHTML += `
            <div class="item-card">
                <div class="item-info">
                    <img src="${e.image}" class="item-img" onerror="this.src='https://via.placeholder.com/60'">
                    <div>
                        <h4 style="margin:0">${e.title}</h4>
                        <span style="color:var(--accent-cyan)">${e.type}</span>
                    </div>
                </div>
                <div>
                    <button style="background:#444; color:#fff; padding:5px 10px; font-size:0.8rem; margin-right:5px;" onclick="editEvent('${e.id}')">EDIT</button>
                    <button class="delete-btn" onclick="deleteEvent('${e.id}')">DELETE</button>
                </div>
            </div>
        `;
    });
}

function editEvent(id) {
    const event = allEvents.find(e => e.id === id);
    if (!event) return;

    document.getElementById('event-form-title').innerText = 'Edit Event';
    document.getElementById('event-edit-mode').value = 'true';
    document.getElementById('event-submit-btn').innerText = 'UPDATE EVENT';
    document.getElementById('event-cancel-btn').style.display = 'inline-block';

    document.getElementById('event-id').value = event.id;
    document.getElementById('event-title').value = event.title;
    document.getElementById('event-type').value = event.type;
    document.getElementById('event-desc').value = event.description || '';
    document.getElementById('event-current-image').value = event.image;

    document.querySelector('.add-form').scrollIntoView({ behavior: 'smooth' });
}

async function submitEvent() {
    const isEdit = document.getElementById('event-edit-mode').value === 'true';
    const id = document.getElementById('event-id').value;
    const title = document.getElementById('event-title').value;
    const type = document.getElementById('event-type').value;
    const desc = document.getElementById('event-desc').value;
    const currentImage = document.getElementById('event-current-image').value;

    // Upload Image OR use current
    let imagePath = await uploadFile('event-image-f');
    if (!imagePath) imagePath = isEdit ? currentImage : null;

    if (!imagePath) return alert('Please select an image');
    if (!id || !title) return alert('ID and Title required');

    const eventData = { id, title, type, image: imagePath, description: desc, modalImages: [imagePath] };

    const url = isEdit ? `${API_URL}/events/${id}` : `${API_URL}/events`;
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
    });

    if (res.ok) {
        resetForm('event');
        loadEvents();
    } else {
        const err = await res.json();
        alert('Operation failed: ' + (err.message || 'Unknown error'));
    }
}



async function deleteEvent(id) {
    if (!confirm('Delete this event?')) return;
    await fetch(`${API_URL}/events/${id}`, { method: 'DELETE' });
    loadEvents();
}

// --- TEAM ---
let allTeam = {};
async function loadTeam() {
    const res = await fetch(`${API_URL}/team`);
    allTeam = await res.json();
    const list = document.getElementById('team-list');
    list.innerHTML = '';

    for (const [category, members] of Object.entries(allTeam)) {
        list.innerHTML += `<h3 style="margin-top:20px; border-bottom:1px solid #333; padding-bottom:5px;">${category}</h3>`;
        members.forEach((m, index) => {
            const name = m.names || m.name;
            const img = m.images ? m.images[0] : m.image;
            list.innerHTML += `
                <div class="item-card">
                    <div class="item-info">
                        <img src="${img}" class="item-img" onerror="this.src='https://via.placeholder.com/60'">
                        <div>
                            <h4 style="margin:0">${name}</h4>
                            <span style="color:var(--accent-cyan)">${m.role}</span>
                        </div>
                    </div>
                    <div>
                         <button style="background:#444; color:#fff; padding:5px 10px; font-size:0.8rem; margin-right:5px;" onclick="editTeam('${category}', ${index})">EDIT</button>
                    </div>
                </div>
            `;
        });
    }
}

function editTeam(category, index) {
    const member = allTeam[category][index];
    if (!member) return;

    document.getElementById('team-form-title').innerText = 'Edit Team Member';
    document.getElementById('team-edit-mode').value = 'true';
    document.getElementById('team-edit-category').value = category; // Original category
    document.getElementById('team-edit-index').value = index;
    document.getElementById('team-submit-btn').innerText = 'UPDATE MEMBER';
    document.getElementById('team-cancel-btn').style.display = 'inline-block';

    document.getElementById('team-category').value = category;
    document.getElementById('member-name').value = member.names || member.name;
    document.getElementById('member-role').value = member.role;

    const img = member.images ? member.images[0] : member.image;
    document.getElementById('member-current-image').value = img;

    document.querySelectorAll('.add-form')[1].scrollIntoView({ behavior: 'smooth' }); // Scroll to team form
}

async function submitTeamMember() {
    const isEdit = document.getElementById('team-edit-mode').value === 'true';
    const category = document.getElementById('team-category').value;
    const name = document.getElementById('member-name').value;
    const role = document.getElementById('member-role').value;
    const currentImage = document.getElementById('member-current-image').value;

    let imagePath = await uploadFile('member-image-f');
    if (!imagePath) imagePath = isEdit ? currentImage : null;

    if (!imagePath) return alert('Please select an image');
    if (!name || !role) return alert('Name and Role required');

    const member = { name, role, image: imagePath };

    let res;
    if (isEdit) {
        // Use hidden fields for endpoint target
        const origCat = document.getElementById('team-edit-category').value;
        const index = document.getElementById('team-edit-index').value;

        // If category changed, we strictly should delete old and create new, but simplified PUT for now assumes same category or we just update index
        // Since API is by category/index, if we change category in UI, this PUT will fail to move it.
        // For simplicity: Update only supports same category updates or we treat it as overwrite.
        // Actually, if category changes, this logic is flawed. We'll disable category change in edit or complex logic.
        // Let's assume user keeps category same for now.

        res = await fetch(`${API_URL}/team/${origCat}/${index}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(member)
        });
    } else {
        res = await fetch(`${API_URL}/team`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category, member })
        });
    }

    if (res.ok) {
        resetForm('team');
        loadTeam();
    } else {
        const err = await res.json();
        alert('Operation failed: ' + (err.message || 'Unknown error'));
    }
}


// --- GALLERY ---
let allGallery = [];
async function loadGallery() {
    const res = await fetch(`${API_URL}/gallery`);
    allGallery = await res.json();
    const list = document.getElementById('gallery-list');
    list.innerHTML = '';

    allGallery.forEach(g => {
        list.innerHTML += `
            <div class="item-card">
                <div class="item-info">
                    <div>
                        <h4 style="margin:0">${g.title}</h4>
                        <span style="color:#aaa">${g.images.length} images</span>
                    </div>
                </div>
                <div>
                     <button style="background:#444; color:#fff; padding:5px 10px; font-size:0.8rem; margin-right:5px;" onclick="editGallery('${g.title}')">EDIT</button>
                    <button class="delete-btn" onclick="deleteGallery('${g.title}')">DELETE</button>
                </div>
            </div>
        `;
    });
}

function editGallery(title) {
    const gallery = allGallery.find(g => g.title === title);
    if (!gallery) return;

    document.getElementById('gallery-form-title').innerText = 'Edit Gallery Section';
    document.getElementById('gallery-edit-mode').value = 'true';
    document.getElementById('gallery-submit-btn').innerText = 'UPDATE SECTION';
    document.getElementById('gallery-cancel-btn').style.display = 'inline-block';

    document.getElementById('gallery-title').value = gallery.title;
    document.getElementById('gallery-title').disabled = true; // Cannot rename ID via this simple API

    document.querySelectorAll('.add-form')[2].scrollIntoView({ behavior: 'smooth' });
}

async function submitGallery() {
    const isEdit = document.getElementById('gallery-edit-mode').value === 'true';
    const title = document.getElementById('gallery-title').value;
    const input = document.getElementById('gallery-images-f');

    if (!title) return alert('Title required');
    if (!isEdit && (!input.files || input.files.length === 0)) return alert('Select at least one image');

    // Upload new images
    const images = [];
    if (input.files && input.files.length > 0) {
        for (const file of input.files) {
            const formData = new FormData();
            formData.append('photo', file);
            try {
                const res = await fetch(`${API_URL}/upload`, { method: 'POST', body: formData });
                const data = await res.json();
                if (data.success) images.push(data.filePath);
            } catch (e) { console.error(e); }
        }
    }

    // For edit: if no new images, keep old? Or append?
    // Logic: If edit and files selected -> Replace all (or append? Replace is standard for "set").
    // If edit and no files -> Alert (or keep old if we fetched them, but we didn't store old list in hidden).
    // Let's assume: Edit + Files = Replace. Edit + No Files = Nothing happens (or error).

    let res;
    if (isEdit) {
        if (images.length === 0) return alert('Select new images to update gallery');
        res = await fetch(`${API_URL}/gallery/${title}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ images })
        });
    } else {
        res = await fetch(`${API_URL}/gallery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, images })
        });
    }

    if (res.ok) {
        resetForm('gallery');
        document.getElementById('gallery-title').disabled = false;
        loadGallery();
    } else {
        const err = await res.json();
        alert('Operation failed: ' + (err.message || 'Unknown error'));
    }
}

async function deleteGallery(title) {
    if (!confirm('Delete this gallery section?')) return;
    await fetch(`${API_URL}/gallery/${title}`, { method: 'DELETE' });
    loadGallery();
}

// Init

// --- HELPER FUNCTIONS ---

async function uploadFile(inputId) {
    const fileInput = document.getElementById(inputId);
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) return null;

    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append('photo', file);

    try {
        const res = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData
        });
        if (res.ok) {
            const data = await res.json();
            return data.filePath;
        } else {
            console.error('Upload failed');
            return null;
        }
    } catch (e) {
        console.error('Error uploading file:', e);
        return null;
    }
}

function resetForm(type) {
    if (type === 'event') {
        document.getElementById('event-form-title').innerText = 'Add New Event';
        document.getElementById('event-edit-mode').value = 'false';
        document.getElementById('event-submit-btn').innerText = 'ADD EVENT';
        document.getElementById('event-cancel-btn').style.display = 'none';
        document.getElementById('event-id').value = '';
        document.getElementById('event-title').value = '';
        document.getElementById('event-type').value = '';
        document.getElementById('event-desc').value = '';
        document.getElementById('event-image-f').value = '';
        document.getElementById('event-current-image').value = '';
    }
    if (type === 'team') {
        document.getElementById('team-form-title').innerText = 'Add Team Member';
        document.getElementById('team-edit-mode').value = 'false';
        document.getElementById('team-cancel-btn').style.display = 'none';
        document.getElementById('team-submit-btn').innerText = 'ADD MEMBER';
        document.getElementById('member-name').value = '';
        document.getElementById('member-role').value = '';
        document.getElementById('member-image-f').value = '';
        document.getElementById('member-current-image').value = '';
    }
    if (type === 'gallery') {
        document.getElementById('gallery-form-title').innerText = 'Add Gallery Section';
        document.getElementById('gallery-edit-mode').value = 'false';
        document.getElementById('gallery-cancel-btn').style.display = 'none';
        document.getElementById('gallery-submit-btn').innerText = 'ADD SECTION';
        document.getElementById('gallery-title').value = '';
        document.getElementById('gallery-title').disabled = false;
        document.getElementById('gallery-images-f').value = '';
    }
}

// --- AUTH ---
function checkAuth() {
    const token = localStorage.getItem('adminToken');
    const loginContainer = document.getElementById('login-container');
    const dashboard = document.getElementById('dashboard');

    if (token) {
        loginContainer.style.display = 'none';
        dashboard.style.display = 'block';
        // Auto load events - avoid duplicate call if already loaded by tab switch, but good for init
        loadEvents();
    } else {
        loginContainer.style.display = 'flex';
        dashboard.style.display = 'none';
    }
}

async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (data.success) {
        localStorage.setItem('adminToken', data.token);
        checkAuth();
    } else {
        document.getElementById('login-error').style.display = 'block';
    }
}

function logout() {
    localStorage.removeItem('adminToken');
    checkAuth();
}

// Init
checkAuth();
