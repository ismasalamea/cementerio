const express = require('express');
const Configuracion = require('../models/configuracion');
const { authenticateUser, requireAdmin } = require('../middleware/userAuth');

const router = express.Router();
const defaultTitle = 'Cementerio de Sayausí';
const contactFieldLimits = {
  direccion: 200,
  telefono: 40,
  correo: 254,
  logoUrl: 2048
};

const isHttpUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const configResponse = (configuracion) => ({
  titulo: configuracion?.titulo || defaultTitle,
  direccion: configuracion?.direccion || '',
  telefono: configuracion?.telefono || '',
  correo: configuracion?.correo || '',
  logoUrl: configuracion?.logoUrl || ''
});

router.get('/', async (req, res) => {
  try {
    const configuracion = await Configuracion.findById('sistema').lean();
    return res.json(configResponse(configuracion));
  } catch (error) {
    console.error('Error al consultar la configuración del sistema:', error);
    return res.status(500).json({
      success: false,
      msg: 'No se pudo cargar la configuración del sistema.'
    });
  }
});

router.put('/', authenticateUser, requireAdmin, async (req, res) => {
  const titulo = typeof req.body?.titulo === 'string' ? req.body.titulo.trim() : '';
  if (!titulo) {
    return res.status(400).json({
      success: false,
      msg: 'El título del sistema es requerido.'
    });
  }
  if (titulo.length > 80) {
    return res.status(400).json({
      success: false,
      msg: 'El título no puede superar los 80 caracteres.'
    });
  }

  const updates = { titulo };
  for (const [field, maxLength] of Object.entries(contactFieldLimits)) {
    if (req.body[field] === undefined) continue;
    if (typeof req.body[field] !== 'string') {
      return res.status(400).json({
        success: false,
        msg: `El campo ${field} debe ser texto.`
      });
    }

    updates[field] = req.body[field].trim();
    if (updates[field].length > maxLength) {
      return res.status(400).json({
        success: false,
        msg: `El campo ${field} no puede superar los ${maxLength} caracteres.`
      });
    }
  }
  if (updates.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.correo)) {
    return res.status(400).json({
      success: false,
      msg: 'El correo electrónico no es válido.'
    });
  }
  if (updates.logoUrl && !isHttpUrl(updates.logoUrl)) {
    return res.status(400).json({
      success: false,
      msg: 'La imagen debe tener una dirección HTTP o HTTPS válida.'
    });
  }

  try {
    const configuracion = await Configuracion.findByIdAndUpdate(
      'sistema',
      { $set: updates },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return res.json({
      success: true,
      msg: 'Configuración actualizada correctamente.',
      result: configResponse(configuracion)
    });
  } catch (error) {
    console.error('Error al guardar la configuración del sistema:', error);
    return res.status(500).json({
      success: false,
      msg: 'No se pudo guardar la configuración del sistema.'
    });
  }
});

module.exports = router;
