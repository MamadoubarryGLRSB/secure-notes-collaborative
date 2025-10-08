// Configuration et état de l'application
const API_URL = 'http://localhost:3000/api';
let socket;
let currentUser = null;
let editingNoteId = null;

// Éléments du DOM
const authModal = document.getElementById('authModal');
const app = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const createNoteForm = document.getElementById('createNoteForm');
const editNoteForm = document.getElementById('editNoteForm');
const editModal = document.getElementById('editModal');
const notesList = document.getElementById('notesList');
const emptyState = document.getElementById('emptyState');
const currentUserSpan = document.getElementById('currentUser');
const logoutBtn = document.getElementById('logoutBtn');
const tabBtns = document.querySelectorAll('.tab-btn');

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
});

// Initialisation de l'application
function initializeApp() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
        currentUser = JSON.parse(user);
        showApp();
        initializeSocket();
        loadNotes();
    } else {
        showAuthModal();
    }
}

// Configuration des écouteurs d'événements
function setupEventListeners() {
    // Onglets d'authentification
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchAuthTab(tab);
        });
    });

    // Formulaires d'authentification
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);

    // Formulaire de création de note
    createNoteForm.addEventListener('submit', handleCreateNote);

    // Formulaire d'édition de note
    editNoteForm.addEventListener('submit', handleEditNote);

    // Boutons de la modal d'édition
    document.getElementById('closeEditModal').addEventListener('click', closeEditModal);
    document.getElementById('cancelEdit').addEventListener('click', closeEditModal);

    // Déconnexion
    logoutBtn.addEventListener('click', handleLogout);
}

// Basculer entre les onglets de connexion/inscription
function switchAuthTab(tab) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    
    loginForm.classList.remove('active');
    registerForm.classList.remove('active');
    
    if (tab === 'login') {
        loginForm.classList.add('active');
    } else {
        registerForm.classList.add('active');
    }
    
    // Réinitialiser les messages d'erreur
    hideError('loginError');
    hideError('registerError');
}

// Gestion de la connexion
async function handleLogin(e) {
    e.preventDefault();
    hideError('loginError');

    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Erreur de connexion');
        }

        // Stocker le token et les infos utilisateur
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        currentUser = data.user;

        // Afficher l'application
        showApp();
        initializeSocket();
        loadNotes();
        showToast('Connexion réussie !', 'success');

    } catch (error) {
        showError('loginError', error.message);
    }
}

// Gestion de l'inscription
async function handleRegister(e) {
    e.preventDefault();
    hideError('registerError');

    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;
    const passwordConfirm = document.getElementById('registerPasswordConfirm').value;

    if (password !== passwordConfirm) {
        showError('registerError', 'Les mots de passe ne correspondent pas');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Erreur lors de l\'inscription');
        }

        // Stocker le token et les infos utilisateur
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        currentUser = data.user;

        // Afficher l'application
        showApp();
        initializeSocket();
        loadNotes();
        showToast('Inscription réussie !', 'success');

    } catch (error) {
        showError('registerError', error.message);
    }
}

// Déconnexion
function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    
    if (socket) {
        socket.disconnect();
    }
    
    hideApp();
    showAuthModal();
    showToast('Déconnexion réussie', 'info');
}

// Initialisation de Socket.IO
function initializeSocket() {
    socket = io('http://localhost:3000');

    socket.on('connect', () => {
        console.log('Socket.IO connecté');
        document.getElementById('connectionStatus').textContent = 'Connecté';
        
        // Authentifier la connexion Socket.IO
        const token = localStorage.getItem('token');
        if (token) {
            socket.emit('authenticate', token);
        }
    });

    socket.on('disconnect', () => {
        console.log('Socket.IO déconnecté');
        document.getElementById('connectionStatus').textContent = 'Déconnecté';
    });

    socket.on('authenticated', (data) => {
        if (data.success) {
            console.log('Socket.IO authentifié:', data.user);
        } else {
            console.error('Échec authentification Socket.IO:', data.message);
        }
    });

    // Événements temps réel pour les notes
    socket.on('note_created', (note) => {
        addNoteToDOM(note);
        updateEmptyState();
    });

    socket.on('note_updated', (note) => {
        updateNoteInDOM(note);
    });

    socket.on('note_deleted', (noteId) => {
        removeNoteFromDOM(noteId);
        updateEmptyState();
    });

    socket.on('error', (data) => {
        showToast(data.message, 'error');
    });
}

// Charger toutes les notes
async function loadNotes() {
    try {
        const response = await fetch(`${API_URL}/notes`);
        const notes = await response.json();
        
        notesList.innerHTML = '';
        notes.forEach(note => addNoteToDOM(note));
        updateEmptyState();
    } catch (error) {
        console.error('Erreur lors du chargement des notes:', error);
        showToast('Erreur lors du chargement des notes', 'error');
    }
}

// Créer une nouvelle note
async function handleCreateNote(e) {
    e.preventDefault();

    const content = document.getElementById('noteContent').value.trim();
    if (!content) return;

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/notes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Erreur lors de la création de la note');
        }

        // Réinitialiser le formulaire
        document.getElementById('noteContent').value = '';
        showToast('Note créée avec succès !', 'success');

    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Ouvrir la modal d'édition
function openEditModal(noteId, content) {
    editingNoteId = noteId;
    document.getElementById('editNoteContent').value = content;
    editModal.classList.remove('hidden');
}

// Fermer la modal d'édition
function closeEditModal() {
    editingNoteId = null;
    editModal.classList.add('hidden');
}

// Gérer la modification d'une note
async function handleEditNote(e) {
    e.preventDefault();

    const content = document.getElementById('editNoteContent').value.trim();
    if (!content) return;

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/notes/${editingNoteId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Erreur lors de la modification de la note');
        }

        closeEditModal();
        showToast('Note modifiée avec succès !', 'success');

    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Supprimer une note
async function deleteNote(noteId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette note ?')) {
        return;
    }

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}/notes/${noteId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Erreur lors de la suppression de la note');
        }

        showToast('Note supprimée avec succès !', 'success');

    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Ajouter une note au DOM
function addNoteToDOM(note) {
    // Vérifier si la note existe déjà
    const existingNote = document.getElementById(`note-${note.id}`);
    if (existingNote) {
        updateNoteInDOM(note);
        return;
    }

    const noteCard = document.createElement('div');
    noteCard.className = 'note-card';
    noteCard.id = `note-${note.id}`;

    const isOwner = currentUser && currentUser.id === note.authorId;
    const noteDate = new Date(note.createdAt).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    noteCard.innerHTML = `
        <div class="note-header">
            <div class="note-author">
                <span class="note-author-badge">${note.authorUsername}</span>
            </div>
            <div class="note-date">${noteDate}</div>
        </div>
        <div class="note-content">${escapeHtml(note.content)}</div>
        ${isOwner ? `
            <div class="note-actions">
                <button class="btn btn-secondary" onclick="openEditModal(${note.id}, '${escapeHtml(note.content).replace(/'/g, "\\'")}')">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13M18.5 2.5C18.8978 2.1022 19.4374 1.87868 20 1.87868C20.5626 1.87868 21.1022 2.1022 21.5 2.5C21.8978 2.8978 22.1213 3.43739 22.1213 4C22.1213 4.56261 21.8978 5.1022 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    Modifier
                </button>
                <button class="btn btn-danger" onclick="deleteNote(${note.id})">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M3 6H5H21M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    Supprimer
                </button>
            </div>
        ` : ''}
    `;

    notesList.prepend(noteCard);
}

// Mettre à jour une note dans le DOM
function updateNoteInDOM(note) {
    const noteCard = document.getElementById(`note-${note.id}`);
    if (!noteCard) {
        addNoteToDOM(note);
        return;
    }

    const contentDiv = noteCard.querySelector('.note-content');
    if (contentDiv) {
        contentDiv.textContent = note.content;
    }
}

// Supprimer une note du DOM
function removeNoteFromDOM(noteId) {
    const noteCard = document.getElementById(`note-${noteId}`);
    if (noteCard) {
        noteCard.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => noteCard.remove(), 300);
    }
}

// Mettre à jour l'état vide
function updateEmptyState() {
    const hasNotes = notesList.children.length > 0;
    emptyState.classList.toggle('hidden', hasNotes);
}

// Afficher/masquer les sections
function showApp() {
    authModal.classList.add('hidden');
    app.classList.remove('hidden');
    currentUserSpan.textContent = currentUser.username;
}

function hideApp() {
    app.classList.add('hidden');
}

function showAuthModal() {
    authModal.classList.remove('hidden');
    loginForm.reset();
    registerForm.reset();
}

// Gestion des erreurs
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.classList.add('show');
}

function hideError(elementId) {
    const errorElement = document.getElementById(elementId);
    errorElement.classList.remove('show');
}

// Notifications toast
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');

    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Fonction utilitaire pour échapper le HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Animation de fadeOut pour les suppressions
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: scale(1); }
        to { opacity: 0; transform: scale(0.95); }
    }
`;
document.head.appendChild(style);

