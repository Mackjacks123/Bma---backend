const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const multer = require('multer');

// Configure Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, 'public', 'uploads'));
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

app.use(cors());
app.use(express.json()); // Enable JSON body parsing
app.use(express.static(path.join(__dirname, 'public')));

// Upload Endpoint
app.post('/api/upload', upload.single('photo'), (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    // Return path relative to public folder
    const filePath = `uploads/${req.file.filename}`;
    res.json({ success: true, filePath });
});

// Helper to read data
const readData = (file) => {
    try {
        const data = fs.readFileSync(path.join(__dirname, 'data', file), 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error(`Error reading ${file}:`, err);
        return [];
    }
};

// Helper to save data
const saveData = (file, data) => {
    try {
        fs.writeFileSync(path.join(__dirname, 'data', file), JSON.stringify(data, null, 2));
        return true;
    } catch (err) {
        console.error(`Error writing ${file}:`, err);
        return false;
    }
};

// --- AUTHENTICATION ---
// Simple hardcoded credentials for demonstration
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'password123';

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USER && password === ADMIN_PASS) {
        res.json({ success: true, token: 'fake-jwt-token-for-demo' });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

// --- API ENDPOINTS ---

// --- EVENTS CRUD ---
app.get('/api/events', (req, res) => {
    const events = readData('events.json');
    res.json(events);
});

app.post('/api/events', (req, res) => {
    const events = readData('events.json');
    const newEvent = req.body;
    events.push(newEvent);
    if (saveData('events.json', events)) res.json({ success: true, events });
    else res.status(500).json({ success: false, message: 'Failed to save' });
});

app.put('/api/events/:id', (req, res) => {
    let events = readData('events.json');
    const id = req.params.id;
    const updatedEvent = req.body;
    const index = events.findIndex(e => e.id === id);

    if (index !== -1) {
        events[index] = { ...events[index], ...updatedEvent };
        if (saveData('events.json', events)) res.json({ success: true, events });
        else res.status(500).json({ success: false, message: 'Failed to save' });
    } else {
        res.status(404).json({ success: false, message: 'Event not found' });
    }
});

app.delete('/api/events/:id', (req, res) => {
    let events = readData('events.json');
    const id = req.params.id;
    events = events.filter(e => e.id !== id);
    if (saveData('events.json', events)) res.json({ success: true, events });
    else res.status(500).json({ success: false, message: 'Failed to save' });
});

// --- TEAM CRUD ---
app.get('/api/team', (req, res) => {
    const team = readData('team.json');
    res.json(team);
});

app.post('/api/team', (req, res) => {
    // Expects { category: "Core Committee", member: { ... } }
    const { category, member } = req.body;
    const team = readData('team.json');
    if (!team[category]) team[category] = [];
    team[category].push(member);
    if (saveData('team.json', team)) res.json({ success: true, team });
    else res.status(500).json({ success: false, message: 'Failed to save' });
});

app.put('/api/team/:category/:index', (req, res) => {
    const { category, index } = req.params;
    const updatedMember = req.body;
    const team = readData('team.json');

    if (team[category] && team[category][index]) {
        team[category][index] = { ...team[category][index], ...updatedMember };
        if (saveData('team.json', team)) res.json({ success: true, team });
        else res.status(500).json({ success: false, message: 'Failed to save' });
    } else {
        res.status(404).json({ success: false, message: 'Member not found' });
    }
});

// --- GALLERY CRUD ---
app.get('/api/gallery', (req, res) => {
    const gallery = readData('gallery.json');
    res.json(gallery);
});

app.post('/api/gallery', (req, res) => {
    const gallery = readData('gallery.json');
    const newItem = req.body;
    gallery.push(newItem);
    if (saveData('gallery.json', gallery)) res.json({ success: true, gallery });
    else res.status(500).json({ success: false, message: 'Failed to save' });
});

app.put('/api/gallery/:title', (req, res) => {
    const title = req.params.title;
    const { images } = req.body; // Only updating images list for now
    let gallery = readData('gallery.json');

    const index = gallery.findIndex(g => g.title === title);
    if (index !== -1) {
        gallery[index].images = images;
        if (saveData('gallery.json', gallery)) res.json({ success: true, gallery });
        else res.status(500).json({ success: false, message: 'Failed to save' });
    } else {
        res.status(404).json({ success: false, message: 'Gallery not found' });
    }
});

app.delete('/api/gallery/:title', (req, res) => {
    let gallery = readData('gallery.json');
    const title = req.params.title;
    gallery = gallery.filter(g => g.title !== title);
    if (saveData('gallery.json', gallery)) res.json({ success: true, gallery });
    else res.status(500).json({ success: false, message: 'Failed to save' });
});

// --- SETTINGS CRUD ---
app.get('/api/settings', (req, res) => {
    // If settings.json doesn't exist, return defaults
    if (!fs.existsSync(path.join(__dirname, 'data', 'settings.json'))) {
        return res.json({
            logo: 'assets/logo.jpg',
            background: 'assets/bg-video.mp4'
        });
    }
    const settings = readData('settings.json');
    res.json(settings);
});

app.post('/api/settings', (req, res) => {
    console.log('--- POST /api/settings ---');
    console.log('Request Body:', req.body);
    const newSettings = req.body; // Expects { logo: '...', background: '...' }

    // Merge with existing settings
    let settings = {};
    const settingsPath = path.join(__dirname, 'data', 'settings.json');

    if (fs.existsSync(settingsPath)) {
        try {
            settings = readData('settings.json');
        } catch (e) {
            console.error('Error reading existing settings:', e);
        }
    } else {
        console.log('settings.json does not exist, creating new object');
    }

    settings = { ...settings, ...newSettings };
    console.log('Merged Settings to Save:', settings);

    if (saveData('settings.json', settings)) {
        console.log('Settings saved successfully');
        res.json({ success: true, settings });
    } else {
        console.error('Failed to save settings via saveData helper');
        res.status(500).json({ success: false, message: 'Failed to save settings' });
    }
});

// Serve frontend for all other routes
// app.get('*', (req, res) => {
//     const indexPath = path.resolve(__dirname, 'public', 'index.html');
//     console.log('Serving index from:', indexPath);
//     if (!fs.existsSync(indexPath)) {
//         console.error('Index file not found at:', indexPath);
//         return res.status(404).send('Index file not found');
//     }
//     res.sendFile(indexPath);
// });

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
