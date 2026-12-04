const express = require('express');
const mongoose = require('mongoose');
const Boveda = require('../models/boveda');
const Responsable = require('../models/responsable');
const Difunto = require('../models/difunto');
const { handleRouteError, validateObjectId } = require('../utils/routeErrors');

const router = express.Router();
const fields = [
  'bovedaId',
  'responsableId',
  'nombre',
  'apellido',
  'fecha',
  'causamuerte',
  'certificado'
];
const populateRelations = (query) => query
  .populate('bovedaId', 'boveda forma tipo')
  .populate('responsableId', 'nombre cedula');
const pickFields = (body) => Object.fromEntries(
  fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);

const validateRelations = async (data, res) => {
  if (data.bovedaId && !mongoose.isValidObjectId(data.bovedaId)) {
    res.status(400).json({ success: false, msg: 'La bóveda seleccionada no es válida.' });
    return false;
  }
  if (data.responsableId && !mongoose.isValidObjectId(data.responsableId)) {
    res.status(400).json({ success: false, msg: 'El responsable seleccionado no es válido.' });
    return false;
  }

  const [boveda, responsable] = await Promise.all([
    data.bovedaId ? Boveda.exists({ _id: data.bovedaId }) : true,
    data.responsableId ? Responsable.exists({ _id: data.responsableId }) : true
  ]);
  if (!boveda) {
    res.status(400).json({ success: false, msg: 'La bóveda seleccionada no existe.' });
    return false;
  }
  if (!responsable) {
    res.status(400).json({ success: false, msg: 'El responsable seleccionado no existe.' });
    return false;
  }
  return true;
};

router.get('/', async (req, res) => {
  try {
    const difuntos = await populateRelations(
      Difunto.find({}).sort({ apellido: 1, nombre: 1 })
    ).lean();
    return res.json(difuntos);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudieron cargar los difuntos.');
  }
});

router.get('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const difunto = await populateRelations(Difunto.findById(req.params.id)).lean();
    if (!difunto) {
      return res.status(404).json({ success: false, msg: 'Difunto no encontrado.' });
    }
    return res.json(difunto);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo cargar el difunto.');
  }
});

router.post('/', async (req, res) => {
  const data = pickFields(req.body);

  try {
    if (!await validateRelations(data, res)) return;

    const difunto = await new Difunto(data).save();
    const result = await populateRelations(Difunto.findById(difunto._id)).lean();
    return res.status(201).json({
      success: true,
      msg: 'Difunto creado correctamente.',
      result
    });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo crear el difunto.');
  }
});

router.put('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;
  const data = pickFields(req.body);

  try {
    const difunto = await Difunto.findById(req.params.id);
    if (!difunto) {
      return res.status(404).json({ success: false, msg: 'Difunto no encontrado.' });
    }
    if (!await validateRelations(data, res)) return;

    Object.assign(difunto, data);
    await difunto.save();
    const result = await populateRelations(Difunto.findById(difunto._id)).lean();
    return res.json({
      success: true,
      msg: 'Difunto actualizado correctamente.',
      result
    });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo actualizar el difunto.');
  }
});

router.delete('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const difunto = await Difunto.findById(req.params.id);
    if (!difunto) {
      return res.status(404).json({ success: false, msg: 'Difunto no encontrado.' });
    }
    await difunto.deleteOne();
    return res.json({ success: true, msg: 'Difunto eliminado correctamente.' });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo eliminar el difunto.');
  }
});

module.exports = router;
