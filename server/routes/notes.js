const express = require('express');
const noteModel = require('../models/notes');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /notes - Récupérer toutes les notes (accessible à tous)
router.get('/', (req, res) => {
  const notes = noteModel.getAll();
  res.json(notes);
});

// POST /notes - Créer une nouvelle note (authentification requise)
router.post('/', authenticateToken, (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({ 
        error: 'Validation échouée',
        message: 'Le contenu de la note ne peut pas être vide'
      });
    }

    // Créer la note avec l'ID de l'utilisateur authentifié
    const note = noteModel.create(content, req.user.id, req.user.username);

    res.status(201).json({
      message: 'Note créée avec succès',
      note
    });
  } catch (error) {
    console.error('Erreur lors de la création de la note:', error);
    res.status(500).json({ 
      error: 'Erreur serveur',
      message: 'Une erreur est survenue lors de la création de la note'
    });
  }
});

// PUT /notes/:id - Mettre à jour une note (authentification et autorisation requises)
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({ 
        error: 'Validation échouée',
        message: 'Le contenu de la note ne peut pas être vide'
      });
    }

    const note = noteModel.findById(id);

    if (!note) {
      return res.status(404).json({ 
        error: 'Note introuvable',
        message: 'La note demandée n\'existe pas'
      });
    }

    // Vérifier que l'utilisateur est bien le propriétaire de la note
    if (note.authorId !== req.user.id) {
      return res.status(403).json({ 
        error: 'Accès refusé',
        message: 'Vous ne pouvez modifier que vos propres notes'
      });
    }

    // Mettre à jour la note
    const updatedNote = noteModel.update(id, content);

    res.json({
      message: 'Note mise à jour avec succès',
      note: updatedNote
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la note:', error);
    res.status(500).json({ 
      error: 'Erreur serveur',
      message: 'Une erreur est survenue lors de la mise à jour de la note'
    });
  }
});

// DELETE /notes/:id - Supprimer une note (authentification et autorisation requises)
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;

    const note = noteModel.findById(id);

    if (!note) {
      return res.status(404).json({ 
        error: 'Note introuvable',
        message: 'La note demandée n\'existe pas'
      });
    }

    // Vérifier que l'utilisateur est bien le propriétaire de la note
    if (note.authorId !== req.user.id) {
      return res.status(403).json({ 
        error: 'Accès refusé',
        message: 'Vous ne pouvez supprimer que vos propres notes'
      });
    }

    // Supprimer la note
    const deletedNote = noteModel.delete(id);

    res.json({
      message: 'Note supprimée avec succès',
      note: deletedNote
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de la note:', error);
    res.status(500).json({ 
      error: 'Erreur serveur',
      message: 'Une erreur est survenue lors de la suppression de la note'
    });
  }
});

module.exports = router;

