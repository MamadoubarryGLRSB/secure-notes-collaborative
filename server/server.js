const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const notesRoutes = require('./routes/notes');
const noteModel = require('./models/notes');
const { verifyToken } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);

// Socket.IO - Gestion des connexions en temps réel
io.on('connection', (socket) => {
  console.log(`Nouvelle connexion Socket.IO: ${socket.id}`);

  // Authentification Socket.IO (optionnelle mais recommandée)
  socket.on('authenticate', (token) => {
    const user = verifyToken(token);
    if (user) {
      socket.userId = user.id;
      socket.username = user.username;
      socket.authenticated = true;
      socket.emit('authenticated', { success: true, user: { id: user.id, username: user.username } });
      console.log(`Socket ${socket.id} authentifié pour l'utilisateur ${user.username}`);
    } else {
      socket.emit('authenticated', { success: false, message: 'Token invalide' });
    }
  });

  // Événement de création de note via Socket.IO
  socket.on('create_note', (data) => {
    if (!socket.authenticated) {
      socket.emit('error', { message: 'Authentification requise pour créer une note' });
      return;
    }

    const { content } = data;
    if (!content || content.trim() === '') {
      socket.emit('error', { message: 'Le contenu de la note ne peut pas être vide' });
      return;
    }

    const note = noteModel.create(content, socket.userId, socket.username);
    io.emit('note_created', note);
  });

  // Événement de mise à jour de note via Socket.IO
  socket.on('update_note', (data) => {
    if (!socket.authenticated) {
      socket.emit('error', { message: 'Authentification requise pour modifier une note' });
      return;
    }

    const { id, content } = data;
    const note = noteModel.findById(id);

    if (!note) {
      socket.emit('error', { message: 'Note introuvable' });
      return;
    }

    if (note.authorId !== socket.userId) {
      socket.emit('error', { message: 'Vous ne pouvez modifier que vos propres notes' });
      return;
    }

    const updatedNote = noteModel.update(id, content);
    io.emit('note_updated', updatedNote);
  });

  // Événement de suppression de note via Socket.IO
  socket.on('delete_note', (noteId) => {
    if (!socket.authenticated) {
      socket.emit('error', { message: 'Authentification requise pour supprimer une note' });
      return;
    }

    const note = noteModel.findById(noteId);

    if (!note) {
      socket.emit('error', { message: 'Note introuvable' });
      return;
    }

    if (note.authorId !== socket.userId) {
      socket.emit('error', { message: 'Vous ne pouvez supprimer que vos propres notes' });
      return;
    }

    noteModel.delete(noteId);
    io.emit('note_deleted', noteId);
  });

  socket.on('disconnect', () => {
    console.log(`Déconnexion Socket.IO: ${socket.id}`);
  });
});

// Intercepter les changements de notes via l'API REST pour les diffuser via Socket.IO
const originalNoteCreate = noteModel.create;
noteModel.create = function(...args) {
  const note = originalNoteCreate.apply(this, args);
  io.emit('note_created', note);
  return note;
};

const originalNoteUpdate = noteModel.update;
noteModel.update = function(...args) {
  const note = originalNoteUpdate.apply(this, args);
  if (note) {
    io.emit('note_updated', note);
  }
  return note;
};

const originalNoteDelete = noteModel.delete;
noteModel.delete = function(id) {
  const note = originalNoteDelete.apply(this, [id]);
  if (note) {
    io.emit('note_deleted', parseInt(id));
  }
  return note;
};

// Démarrage du serveur
server.listen(PORT, () => {
  console.log(`Serveur démarré sur: http://localhost:${PORT}`);
});

