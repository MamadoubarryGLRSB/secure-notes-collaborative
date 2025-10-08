const express = require('express');
const bcrypt = require('bcrypt');
const userModel = require('../models/users');
const { generateToken } = require('../middleware/auth');

const router = express.Router();

// Route d'inscription
router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validation des données
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Données manquantes',
        message: 'Le nom d\'utilisateur et le mot de passe sont requis'
      });
    }

    if (username.length < 3) {
      return res.status(400).json({ 
        error: 'Validation échouée',
        message: 'Le nom d\'utilisateur doit contenir au moins 3 caractères'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Validation échouée',
        message: 'Le mot de passe doit contenir au moins 6 caractères'
      });
    }

    // Vérifier si l'utilisateur existe déjà
    if (userModel.exists(username)) {
      return res.status(409).json({ 
        error: 'Utilisateur existant',
        message: 'Ce nom d\'utilisateur est déjà pris'
      });
    }

    // Hacher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Créer l'utilisateur
    const user = userModel.create(username, hashedPassword);

    // Générer un token JWT
    const token = generateToken(user);

    res.status(201).json({
      message: 'Inscription réussie',
      token,
      user: {
        id: user.id,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    res.status(500).json({ 
      error: 'Erreur serveur',
      message: 'Une erreur est survenue lors de l\'inscription'
    });
  }
});

// Route de connexion
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validation des données
    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Données manquantes',
        message: 'Le nom d\'utilisateur et le mot de passe sont requis'
      });
    }

    // Trouver l'utilisateur
    const user = userModel.findByUsername(username);
    if (!user) {
      return res.status(401).json({ 
        error: 'Authentification échouée',
        message: 'Nom d\'utilisateur ou mot de passe incorrect'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Authentification échouée',
        message: 'Nom d\'utilisateur ou mot de passe incorrect'
      });
    }

    // Générer un token JWT
    const token = generateToken(user);

    res.json({
      message: 'Connexion réussie',
      token,
      user: {
        id: user.id,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    res.status(500).json({ 
      error: 'Erreur serveur',
      message: 'Une erreur est survenue lors de la connexion'
    });
  }
});

// Route pour vérifier le token (optionnelle, utile pour le frontend)
router.get('/verify', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ valid: false });
  }

  const { verifyToken } = require('../middleware/auth');
  const user = verifyToken(token);

  if (!user) {
    return res.status(401).json({ valid: false });
  }

  res.json({ 
    valid: true,
    user: {
      id: user.id,
      username: user.username
    }
  });
});

module.exports = router;

