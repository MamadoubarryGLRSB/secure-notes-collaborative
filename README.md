# Application de Notes Collaboratives Sécurisée

Application de tableau de bord collaboratif en temps réel avec authentification JWT et autorisation basée sur la propriété des données.

## Fonctionnalités

- **Authentification** : Inscription/Connexion avec JWT (24h d'expiration)
- **Gestion des notes** : Création, modification, suppression en temps réel
- **Sécurité** : Seuls les propriétaires peuvent modifier/supprimer leurs notes
- **Temps réel** : Synchronisation instantanée via Socket.IO

## Installation

```bash
# Installer les dépendances
npm install

# Démarrer le serveur
npm start
```

Accédez à l'application : **http://localhost:3000**

## Guide de Test

### 1. Inscription et Connexion
1. Créez un utilisateur `alice` / `password123`
2. Ouvrez un 2ème onglet et créez `bob` / `password456`

### 2. Création de Notes
1. Alice crée une note - Visible instantanément chez Bob
2. Bob crée une note - Visible instantanément chez Alice

### 3. Test des Autorisations
1. Boutons d'action : Seuls visibles sur vos propres notes
2. Modification : Cliquez "Modifier" sur votre note
3. Suppression : Cliquez "Supprimer" sur votre note

## Architecture

### Backend
- **Express.js** : Serveur web
- **Socket.IO** : Communication temps réel
- **JWT** : Authentification sans état
- **bcrypt** : Hachage des mots de passe (10 rounds)

### Frontend
- **HTML/CSS/JS Vanilla** : Interface moderne et responsive
- **Socket.IO Client** : Synchronisation temps réel

### Sécurité
- **Authentification JWT** : Tokens signés avec expiration
- **Autorisation** : Vérification de propriété des ressources
- **Validation** : Côté serveur pour toutes les entrées
- **Protection XSS** : Échappement HTML côté client

## Mécanismes de Sécurité

### Authentification JWT
- Génération de tokens signés avec expiration 24h
- Vérification automatique des tokens sur les routes protégées
- Stockage sécurisé côté client dans localStorage

### Hachage des Mots de Passe
- Utilisation de bcrypt avec 10 rounds de salt
- Aucun mot de passe stocké en clair
- Comparaison sécurisée lors de la connexion

### Autorisation
- Middleware d'authentification sur toutes les routes sensibles
- Vérification de propriété des ressources avant modification/suppression
- Messages d'erreur génériques pour éviter les fuites d'informations

## Checklist de Sécurité

- Mots de passe hachés avec bcrypt
- JWT avec expiration 24h
- Routes d'écriture protégées
- Vérification de propriété des notes
- Validation des données côté serveur
- Protection contre XSS
- Socket.IO authentifié
- Messages d'erreur sécurisés

## Points d'Amélioration (Production)

1. Base de données persistante (MongoDB, PostgreSQL)
2. Variables d'environnement pour les secrets
3. HTTPS pour chiffrer les communications
4. Rate limiting contre les attaques par force brute
5. Refresh tokens pour une meilleure gestion des sessions

---

**Développé dans le cadre d'un TP de sécurité des applications web - ESGI**

