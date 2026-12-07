const express = require('express');
const mongoose = require('mongoose');
const Responsable = require('../models/responsable');
const Boveda = require('../models/boveda');
const Difunto = require('../models/difunto');
const { handleRouteError, validateObjectId } = require('../utils/routeErrors');

const router = express.Router();
const fields = ['cedula', 'nombre', 'direccion', 'correo', 'telefono', 'bovedas'];
const pickFields = (body) => Object.fromEntries(
  fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);
const populateBovedas = (query) => query.populate('bovedas', 'boveda forma');

const validateBovedas = async (data, res, required = false) => {
  if (data.bovedas === undefined) {
    if (!required) return true;
    res.status(400).json({ success: false, msg: 'Asigna al menos una bóveda al responsable.' });
    return false;
  }
  if (!Array.isArray(data.bovedas) || (required && data.bovedas.length === 0)) {
    res.status(400).json({ success: false, msg: 'Asigna al menos una bóveda al responsable.' });
    return false;
  }

  if (data.bovedas.length === 0) return true;

  const bovedaIds = [...new Set(data.bovedas.map(String))];
  if (bovedaIds.some((id) => !mongoose.isValidObjectId(id))) {
    res.status(400).json({ success: false, msg: 'Una o más bóvedas seleccionadas no son válidas.' });
    return false;
  }

  const existingBovedas = await Boveda.countDocuments({ _id: { $in: bovedaIds } });
  if (existingBovedas !== bovedaIds.length) {
    res.status(400).json({ success: false, msg: 'Una o más bóvedas seleccionadas no existen.' });
    return false;
  }

  data.bovedas = bovedaIds;
  return true;
};

router.get('/', async (req, res) => {
  try {
    const responsables = await populateBovedas(
      Responsable.find({}).sort({ nombre: 1 })
    ).lean();
    return res.json(responsables);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudieron cargar los responsables.');
  }
});

router.get('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const responsable = await populateBovedas(Responsable.findById(req.params.id));
    if (!responsable) {
      return res.status(404).json({ success: false, msg: 'Responsable no encontrado.' });
    }
    return res.json(responsable);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo cargar el responsable.');
  }
});

router.post('/', async (req, res) => {
  const data = pickFields(req.body);

  try {
    if (!await validateBovedas(data, res, true)) return;

    const responsable = await new Responsable(data).save();
    const result = await populateBovedas(Responsable.findById(responsable._id)).lean();
    return res.status(201).json({
      success: true,
      msg: 'Responsable creado correctamente.',
      result
    });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo crear el responsable.');
  }
});

router.put('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const responsable = await Responsable.findById(req.params.id);
    if (!responsable) {
      return res.status(404).json({ success: false, msg: 'Responsable no encontrado.' });
    }
    const data = pickFields(req.body);
    if (data.bovedas !== undefined && !await validateBovedas(data, res)) return;

    Object.assign(responsable, data);
    await responsable.save();
    const result = await populateBovedas(Responsable.findById(responsable._id)).lean();
    return res.json({
      success: true,
      msg: 'Responsable actualizado correctamente.',
      result
    });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo actualizar el responsable.');
  }
});

router.delete('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const responsable = await Responsable.findById(req.params.id);
    if (!responsable) {
      return res.status(404).json({ success: false, msg: 'Responsable no encontrado.' });
    }
    if (await Difunto.exists({ responsableId: responsable._id })) {
      return res.status(409).json({
        success: false,
        msg: 'No se puede eliminar un responsable asignado a uno o más difuntos.'
      });
    }

    await responsable.deleteOne();
    return res.json({ success: true, msg: 'Responsable eliminado correctamente.' });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo eliminar el responsable.');
  }
});

module.exports = router;
