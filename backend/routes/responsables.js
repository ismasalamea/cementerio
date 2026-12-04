const express = require('express');
const Responsable = require('../models/responsable');
const Difunto = require('../models/difunto');
const { handleRouteError, validateObjectId } = require('../utils/routeErrors');

const router = express.Router();
const fields = ['cedula', 'nombre', 'direccion', 'correo', 'telefono'];
const pickFields = (body) => Object.fromEntries(
  fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);

router.get('/', async (req, res) => {
  try {
    const responsables = await Responsable.find({}).sort({ nombre: 1 }).lean();
    return res.json(responsables);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudieron cargar los responsables.');
  }
});

router.get('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const responsable = await Responsable.findById(req.params.id);
    if (!responsable) {
      return res.status(404).json({ success: false, msg: 'Responsable no encontrado.' });
    }
    return res.json(responsable);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo cargar el responsable.');
  }
});

router.post('/', async (req, res) => {
  try {
    const responsable = await new Responsable(pickFields(req.body)).save();
    return res.status(201).json({
      success: true,
      msg: 'Responsable creado correctamente.',
      result: responsable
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
    Object.assign(responsable, pickFields(req.body));
    await responsable.save();
    return res.json({
      success: true,
      msg: 'Responsable actualizado correctamente.',
      result: responsable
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
