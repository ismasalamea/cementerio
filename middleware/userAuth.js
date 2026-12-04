const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/usuarios');

const secret = process.env.JWT_SECRET || (
  process.env.NODE_ENV === 'production' ? null : crypto.randomBytes(32).toString('hex')
);

if (!secret) {
  throw new Error('JWT_SECRET es requerido cuando NODE_ENV=production.');
}

const createAccessToken = (userId) => jwt.sign({}, secret, {
  subject: userId,
  expiresIn: '8h'
});

const authenticateUser = async (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) {
    return res.status(401).json({ success: false, msg: 'Debes iniciar sesión.' });
  }

  try {
    const payload = jwt.verify(token, secret);
    const user = await Usuario.findById(payload.sub).select('_id rol estado');
    if (!user || user.estado === false) {
      return res.status(401).json({ success: false, msg: 'La sesión ya no es válida.' });
    }

    req.auth = {
      userId: user._id.toString(),
      role: user.rol || 'usuario'
    };
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, msg: 'La sesión ya no es válida.' });
    }
    return next(error);
  }
};

const requireAdmin = (req, res, next) => {
  if (req.auth.role !== 'admin') {
    return res.status(403).json({ success: false, msg: 'Se requieren permisos de administrador.' });
  }
  return next();
};

module.exports = { authenticateUser, createAccessToken, requireAdmin };
