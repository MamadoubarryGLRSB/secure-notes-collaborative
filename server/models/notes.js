// Modèle de gestion des notes en mémoire
let notes = [];
let nextNoteId = 1;

const noteModel = {
  // Récupérer toutes les notes
  getAll() {
    return notes;
  },

  // Trouver une note par ID
  findById(id) {
    return notes.find(note => note.id === parseInt(id));
  },

  // Créer une nouvelle note
  create(content, authorId, authorUsername) {
    const note = {
      id: nextNoteId++,
      content,
      authorId,
      authorUsername,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    notes.push(note);
    return note;
  },

  // Mettre à jour une note
  update(id, content) {
    const note = this.findById(id);
    if (note) {
      note.content = content;
      note.updatedAt = new Date();
      return note;
    }
    return null;
  },

  // Supprimer une note
  delete(id) {
    const index = notes.findIndex(note => note.id === parseInt(id));
    if (index !== -1) {
      const deletedNote = notes.splice(index, 1)[0];
      return deletedNote;
    }
    return null;
  },

  // Vérifier si une note appartient à un utilisateur
  isOwner(noteId, userId) {
    const note = this.findById(noteId);
    return note && note.authorId === userId;
  }
};

module.exports = noteModel;

