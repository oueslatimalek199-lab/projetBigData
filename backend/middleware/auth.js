const jwt = require('jsonwebtoken');

// Vérifie le token et attache l'utilisateur (avec son schoolId) à la requête
exports.auth = (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Non authentifié' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role, schoolId }
    next();
  } catch {
    res.status(401).json({ message: 'Token invalide' });
  }
};

// Autorise seulement certains rôles : allow('admin', 'directeur')
exports.allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: 'Accès refusé' });