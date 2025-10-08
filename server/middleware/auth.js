const jwt = require('jsonwebtoken');

// Clé secrète pour signer les JWT (en production, utiliser une variable d'environnement)
const JWT_SECRET = 'votre_secret_jwt_super_securise_a_changer_en_production';

// Middleware d'authentification
const authenticateToken = (req, res, next) => {
  // Récupérer le token depuis l'en-tête Authorization
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ 
      error: 'Token manquant',
      message: 'Authentification requise pour accéder à cette ressource'
    });
  }

  // Vérifier et décoder le token
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        error: 'Token invalide',
        message: 'Le token fourni est invalide ou expiré'
      });
    }

    // Attacher les informations de l'utilisateur à la requête
    req.user = user;
    next();
  });
};

// Fonction pour générer un token JWT
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      username: user.username 
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Fonction pour vérifier un token (pour Socket.IO)
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

module.exports = {
  authenticateToken,
  generateToken,
  verifyToken,
  JWT_SECRET
};

