const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const Usuario = require('../models/usuarios');
const { authenticateUser, createAccessToken, requireAdmin } = require('../middleware/userAuth');

const router = express.Router();
const passwordRounds = 12;

const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  handler: (req, res) => {
    res.status(429).json({ success: false, msg: 'Demasiados intentos. Inténtalo de nuevo en unos minutos.' });
  }
});

const publicUser = (user) => ({
  _id: user._id,
  nombre: user.nombre,
  apellido: user.apellido,
  correo: user.correo,
  usuario: user.usuario,
  fecha: user.fecha,
  estado: user.estado,
  rol: user.rol || 'usuario'
});

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map(({ message }) => message).join(' ');
    return res.status(400).json({ success: false, msg: message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, msg: 'El nombre de usuario ya existe.' });
  }
  console.error(error);
  return res.status(500).json({ success: false, msg: 'Ocurrió un error al procesar la solicitud.' });
};

router.post('/login', loginLimiter, async (req, res) => {
  const username = typeof req.body.usuario === 'string' ? req.body.usuario.trim() : '';
  const password = typeof req.body.contrasena === 'string' ? req.body.contrasena : '';

  if (!username || !password) {
    return res.status(400).json({ success: false, msg: 'Usuario y contraseña son requeridos.' });
  }

  try {
    const user = await Usuario.findOne({ usuario: username });
    if (!user || user.estado === false) {
      return res.status(401).json({ success: false, msg: 'Usuario o contraseña incorrectos.' });
    }

    const storedPassword = user.contrasena;
    const isHashedPassword = /^\$2[aby]\$\d{2}\$/.test(storedPassword);
    const passwordMatches = isHashedPassword
      ? await bcrypt.compare(password, storedPassword)
      : password === storedPassword;

    if (!passwordMatches) {
      return res.status(401).json({ success: false, msg: 'Usuario o contraseña incorrectos.' });
    }

    if (!isHashedPassword) {
      user.contrasena = await bcrypt.hash(password, passwordRounds);
      await user.save();
    }

    const token = createAccessToken(user._id.toString());
    return res.json({ success: true, token, user: publicUser(user) });
  } catch (error) {
    return handleError(res, error);
  }
});

router.use(authenticateUser, requireAdmin);

router.get('/', async (req, res) => {
  try {
    const users = await Usuario.find({}).sort({ apellido: 1, nombre: 1 });
    return res.json(users.map(publicUser));
  } catch (error) {
    return handleError(res, error);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const user = await Usuario.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, msg: 'Usuario no encontrado.' });
    }
    return res.json(publicUser(user));
  } catch (error) {
    return handleError(res, error);
  }
});

router.post('/', async (req, res) => {
  const password = typeof req.body.contrasena === 'string' ? req.body.contrasena : '';
  if (password.length < 8) {
    return res.status(400).json({ success: false, msg: 'La contraseña debe tener al menos 8 caracteres.' });
  }
  if (req.body.rol && !['admin', 'usuario'].includes(req.body.rol)) {
    return res.status(400).json({ success: false, msg: 'El rol seleccionado no es válido.' });
  }

  try {
    const username = typeof req.body.usuario === 'string' ? req.body.usuario.trim() : '';
    if (await Usuario.exists({ usuario: username })) {
      return res.status(409).json({ success: false, msg: 'El nombre de usuario ya existe.' });
    }

    const user = new Usuario({
      nombre: req.body.nombre,
      apellido: req.body.apellido,
      correo: req.body.correo,
      usuario: username,
      contrasena: await bcrypt.hash(password, passwordRounds),
      fecha: req.body.fecha,
      estado: req.body.estado === undefined ? true : req.body.estado,
      rol: req.body.rol || 'usuario'
    });

    await user.save();
    return res.status(201).json({
      success: true,
      msg: 'Usuario creado correctamente.',
      result: publicUser(user)
    });
  } catch (error) {
    return handleError(res, error);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const user = await Usuario.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, msg: 'Usuario no encontrado.' });
    }
    const wasAdmin = user.rol === 'admin';

    const fields = ['nombre', 'apellido', 'correo', 'fecha', 'estado'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    });

    if (req.body.usuario !== undefined) {
      const username = typeof req.body.usuario === 'string' ? req.body.usuario.trim() : '';
      if (await Usuario.exists({ usuario: username, _id: { $ne: user._id } })) {
        return res.status(409).json({ success: false, msg: 'El nombre de usuario ya existe.' });
      }
      user.usuario = username;
    }

    if (req.body.rol !== undefined) {
      if (!['admin', 'usuario'].includes(req.body.rol)) {
        return res.status(400).json({ success: false, msg: 'El rol seleccionado no es válido.' });
      }
      user.rol = req.body.rol;
    }

    if (req.body.contrasena) {
      if (typeof req.body.contrasena !== 'string' || req.body.contrasena.length < 8) {
        return res.status(400).json({ success: false, msg: 'La contraseña debe tener al menos 8 caracteres.' });
      }
      user.contrasena = await bcrypt.hash(req.body.contrasena, passwordRounds);
    }

    if (wasAdmin && (user.rol !== 'admin' || user.estado === false) &&
      await Usuario.countDocuments({ rol: 'admin', estado: { $ne: false } }) <= 1) {
      return res.status(409).json({ success: false, msg: 'Debe quedar al menos un administrador activo.' });
    }

    await user.save();
    return res.json({
      success: true,
      msg: 'Usuario actualizado correctamente.',
      result: publicUser(user)
    });
  } catch (error) {
    return handleError(res, error);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (req.auth.userId === req.params.id) {
      return res.status(400).json({ success: false, msg: 'No puedes eliminar tu propia cuenta.' });
    }

    const user = await Usuario.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, msg: 'Usuario no encontrado.' });
    }

    if (user.rol === 'admin' && user.estado !== false &&
      await Usuario.countDocuments({ rol: 'admin', estado: { $ne: false } }) <= 1) {
      return res.status(409).json({ success: false, msg: 'Debe quedar al menos un administrador activo.' });
    }

    await user.deleteOne();
    return res.json({
      success: true,
      msg: 'Usuario eliminado correctamente.',
      result: publicUser(user)
    });
  } catch (error) {
    return handleError(res, error);
  }
});

module.exports = router;
