const express = require('express');
const Boveda = require('../models/boveda');
const Difunto = require('../models/difunto');
const Pago = require('../models/pago');
const Responsable = require('../models/responsable');
const { handleRouteError, validateObjectId } = require('../utils/routeErrors');

const router = express.Router();
const fields = ['boveda', 'tipo', 'forma', 'estado', 'valor', 'observacion'];
const pickFields = (body) => Object.fromEntries(
  fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);

router.get('/', async (req, res) => {
  try {
    const bovedas = await Boveda.find({}).sort({ boveda: 1 }).lean();
    return res.json(bovedas);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudieron cargar las bóvedas.');
  }
});

router.get('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const boveda = await Boveda.findById(req.params.id);
    if (!boveda) {
      return res.status(404).json({ success: false, msg: 'Bóveda no encontrada.' });
    }
    return res.json(boveda);
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo cargar la bóveda.');
  }
});

router.post('/', async (req, res) => {
  try {
    const boveda = await new Boveda(pickFields(req.body)).save();
    return res.status(201).json({
      success: true,
      msg: 'Bóveda creada correctamente.',
      result: boveda
    });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo crear la bóveda.');
  }
});

router.put('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const boveda = await Boveda.findById(req.params.id);
    if (!boveda) {
      return res.status(404).json({ success: false, msg: 'Bóveda no encontrada.' });
    }
    Object.assign(boveda, pickFields(req.body));
    await boveda.save();
    return res.json({
      success: true,
      msg: 'Bóveda actualizada correctamente.',
      result: boveda
    });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo actualizar la bóveda.');
  }
});

router.delete('/:id', async (req, res) => {
  if (!validateObjectId(req.params.id, res)) return;

  try {
    const boveda = await Boveda.findById(req.params.id);
    if (!boveda) {
      return res.status(404).json({ success: false, msg: 'Bóveda no encontrada.' });
    }

    const [hasDifuntos, hasPagos, hasResponsables] = await Promise.all([
      Difunto.exists({ bovedaId: boveda._id }),
      Pago.exists({ codboveda: boveda._id.toString() }),
      Responsable.exists({ bovedas: boveda._id })
    ]);

    if (hasDifuntos || hasPagos || hasResponsables) {
      return res.status(409).json({
        success: false,
        msg: 'No se puede eliminar una bóveda que tiene difuntos, pagos o está asignada a un responsable.'
      });
    }

    await boveda.deleteOne();
    return res.json({ success: true, msg: 'Bóveda eliminada correctamente.' });
  } catch (error) {
    return handleRouteError(res, error, 'No se pudo eliminar la bóveda.');
  }
});

module.exports = router;
