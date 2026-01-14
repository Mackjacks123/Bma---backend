document.addEventListener('DOMContentLoaded', () => {
    fetchEvents();
    fetchTeam();
    fetchGallery();
    fetchSettings();
});

// --- FETCH SETTINGS ---
async function fetchSettings() {
    try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const settings = await res.json();

        if (settings.logo) {
            document.getElementById('site-logo').src = settings.logo;
        }
        if (settings.background) {
            const video = document.getElementById('bg-video');
            const source = document.getElementById('bg-video-source');
            // Only update if changed to avoid flicker/reload on every refresh if we had caching logic, 
            // but here simpler is better.
            source.src = settings.background;
            video.load();
        }
    } catch (err) {
        console.error('Error fetching settings:', err);
    }
}

// --- FETCH & RENDER EVENTS ---
async function fetchEvents() {
    try {
        const res = await fetch('/api/events');
        const events = await res.json();
        const container = document.querySelector('.events-grid');
        container.innerHTML = '';

        events.forEach(event => {
            const eventEl = document.createElement('div');
            eventEl.className = 'event-square';
            // Escaping quotes for onclick
            const title = event.title.replace(/'/g, "\\'");
            const desc = event.description.replace(/'/g, "\\'");
            const images = JSON.stringify(event.modalImages).replace(/"/g, "&quot;");

            eventEl.innerHTML = `
                <div class="event-img-container">
                    <img src="${event.image}" alt="${event.title}">
                </div>
                <div class="event-info"><span>${event.type}</span><h3>${event.title}</h3></div>
            `;
            eventEl.onclick = () => openModal(event.title, event.description, event.modalImages, true);
            container.appendChild(eventEl);
        });
    } catch (err) {
        console.error('Error fetching events:', err);
    }
}

// --- FETCH & RENDER TEAM ---
async function fetchTeam() {
    try {
        const res = await fetch('/api/team');
        const teamData = await res.json();
        const container = document.querySelector('.tree-container');
        container.innerHTML = '';

        for (const [section, members] of Object.entries(teamData)) {
            const branchTitle = document.createElement('div');
            branchTitle.className = 'team-branch-title';
            branchTitle.innerText = section;
            container.appendChild(branchTitle);

            const tier = document.createElement('div');
            tier.className = 'tier';

            members.forEach((member, index) => {
                const card = document.createElement('div');
                card.className = 'member-card';
                // Add animation delay based on index
                card.style.animationDelay = `${(index + 1) * 0.1}s`;

                if (member.isDual) {
                    card.innerHTML = `
                        <div class="dual-head-container">
                            <div class="dual-photo"><img src="${member.images[0]}"></div>
                            <div class="dual-photo"><img src="${member.images[1]}"></div>
                        </div>
                        <div class="role">${member.role}</div>
                        <div class="name">${member.names}</div>
                    `;
                } else {
                    card.innerHTML = `
                        <div class="photo-frame"><img src="${member.image}"></div>
                        <div class="role">${member.role}</div>
                        <div class="name">${member.name}</div>
                    `;
                }
                tier.appendChild(card);
            });
            container.appendChild(tier);
        }
    } catch (err) {
        console.error('Error fetching team:', err);
    }
}

// --- FETCH & RENDER GALLERY ---
async function fetchGallery() {
    try {
        const res = await fetch('/api/gallery');
        const sections = await res.json();
        const container = document.getElementById('gallery');
        // Keep the title/subtitle, remove old grids
        // To be safe, let's clear everything after the title
        const existingTitle = container.querySelector('.section-title');

        // Remove all existing gallery-section elements
        container.querySelectorAll('.gallery-section').forEach(e => e.remove());

        sections.forEach((section, index) => {
            const sectionEl = document.createElement('div');
            sectionEl.className = 'gallery-section';
            sectionEl.style.animationDelay = `${(index + 1) * 0.1}s`;

            let imagesHtml = '';
            section.images.forEach(img => {
                // Determine images for modal - currently just showing single image in modal for gallery items
                // as per previous code logic: openModal(title, '', [this_image], false)
                const imgEscaped = img.replace(/'/g, "\\'");
                // We pass an array with just this image for the modal
                // Or if we want to show all images in that section, we could pass all. 
                // The original code passed only the clicked image.
                imagesHtml += `
                    <div class="gallery-img-card" onclick="openModal('${section.title}', '', ['${imgEscaped.replace(/\\/g, '\\\\')}'], false)">
                        <img src="${img}">
                    </div>
                `;
            });

            sectionEl.innerHTML = `
                <div class="gallery-head">${section.title}</div>
                <div class="gallery-grid">
                    ${imagesHtml}
                </div>
            `;
            container.appendChild(sectionEl);
        });
    } catch (err) {
        console.error('Error fetching gallery:', err);
    }
}
