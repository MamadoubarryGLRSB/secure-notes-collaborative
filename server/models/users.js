// Modèle de gestion des utilisateurs en mémoire
let users = [];
let nextUserId = 1;

const userModel = {
  // Récupérer tous les utilisateurs
  getAll() {
    return users;
  },

  // Trouver un utilisateur par ID
  findById(id) {
    return users.find(user => user.id === id);
  },

  // Trouver un utilisateur par nom d'utilisateur
  findByUsername(username) {
    return users.find(user => user.username === username);
  },

  // Créer un nouvel utilisateur
  create(username, hashedPassword) {
    const user = {
      id: nextUserId++,
      username,
      password: hashedPassword,
      createdAt: new Date()
    };
    users.push(user);
    return user;
  },

  // Vérifier si un utilisateur existe
  exists(username) {
    return users.some(user => user.username === username);
  }
};

module.exports = userModel;

