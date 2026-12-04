const mongoose = require('mongoose');
const Boveda = require('../models/boveda');
const Difunto = require('../models/difunto');
const Pago = require('../models/pago');
const Responsable = require('../models/responsable');
const Cliente = require('../models/clientes');
const config = require('../config/db');

const vaultFields = ['tipo', 'forma', 'estado', 'valor', 'observacion'];
const responsibleFields = ['cedula', 'nombre', 'direccion', 'correo', 'telefono'];
const deceasedFields = ['nombre', 'apellido', 'fecha', 'causamuerte', 'certificado'];

const normalizeVault = (client) => ({
  boveda: String(client.boveda || '').trim(),
  tipo: String(client.tipo || '').trim(),
  forma: String(client.forma || '').trim(),
  estado: client.estado !== false,
  valor: Number(client.valor) || 0,
  observacion: String(client.observacion || '').trim()
});

const normalizeResponsible = (client) => ({
  cedula: String(client.cedula || '').trim(),
  nombre: String(client.responsable || '').trim(),
  direccion: String(client.direccion || '').trim(),
  correo: String(client.correo || '').trim().toLowerCase(),
  telefono: String(client.telefono || '').trim()
});

const normalizeDeceased = (client) => ({
  nombre: String(client.nombre || '').trim(),
  apellido: String(client.apellido || '').trim(),
  fecha: client.fecha ? new Date(client.fecha) : null,
  causamuerte: String(client.causamuerte || '').trim(),
  certificado: String(client.certificado || '').trim()
});

const comparableValue = (value) => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  return String(value ?? '');
};

const sameFields = (left, right, fields) =>
  fields.every((field) => comparableValue(left[field]) === comparableValue(right[field]));

const groupBy = (items, keyFor) => {
  const groups = new Map();
  items.forEach((item) => {
    const key = keyFor(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return groups;
};

const validateLegacyClient = (client) => {
  const errors = [];
  const vault = normalizeVault(client);
  const responsible = normalizeResponsible(client);
  const deceased = normalizeDeceased(client);

  if (!vault.boveda) errors.push('código de bóveda');
  if (!vault.tipo) errors.push('tipo de propiedad');
  if (!vault.forma) errors.push('forma del espacio');
  if (!responsible.cedula) errors.push('cédula del responsable');
  if (!responsible.nombre) errors.push('nombre del responsable');
  if (!responsible.direccion) errors.push('dirección del responsable');
  if (!responsible.correo) errors.push('correo del responsable');
  if (!responsible.telefono) errors.push('teléfono del responsable');
  if (!deceased.nombre) errors.push('nombre del difunto');
  if (!deceased.apellido) errors.push('apellido del difunto');
  if (!deceased.causamuerte) errors.push('causa de muerte');
  if (!deceased.fecha || Number.isNaN(new Date(deceased.fecha).getTime())) {
    errors.push('fecha de defunción válida');
  }

  return errors;
};

async function migrateClientes({ apply = false } = {}) {
  const clients = await Cliente.find({}).sort({ _id: 1 }).lean();
  const conflicts = [];
  const vaultGroups = groupBy(clients, (client) => normalizeVault(client).boveda);
  const responsibleGroups = groupBy(clients, (client) => normalizeResponsible(client).cedula);
  let existingVaultGroups = new Map();
  let existingResponsibleGroups = new Map();

  clients.forEach((client) => {
    const missing = validateLegacyClient(client);
    if (missing.length) {
      conflicts.push(`Registro ${client._id}: faltan ${missing.join(', ')}.`);
    }
  });

  vaultGroups.forEach((group, code) => {
    if (!code) return;
    const first = normalizeVault(group[0]);
    if (group.some((client) => !sameFields(first, normalizeVault(client), vaultFields))) {
      conflicts.push(`La bóveda ${code} tiene datos de espacio o valores distintos entre registros.`);
    }
  });

  responsibleGroups.forEach((group, cedula) => {
    if (!cedula) return;
    const first = normalizeResponsible(group[0]);
    if (group.some((client) =>
      !sameFields(first, normalizeResponsible(client), responsibleFields.slice(1))
    )) {
      conflicts.push(`La cédula ${cedula} tiene datos de contacto distintos entre registros.`);
    }
  });

  if (clients.length) {
    const codes = [...vaultGroups.keys()].filter(Boolean);
    const cedulas = [...responsibleGroups.keys()].filter(Boolean);
    const vaultIds = [...vaultGroups.values()]
      .filter((group) => normalizeVault(group[0]).boveda)
      .map((group) => group[0]._id);
    const responsibleIds = [...responsibleGroups.values()]
      .filter((group) => normalizeResponsible(group[0]).cedula)
      .map((group) => group[0]._id);
    const [existingVaults, existingResponsables, vaultsWithLegacyIds, responsablesWithLegacyIds] =
      await Promise.all([
      Boveda.find({ boveda: { $in: codes } }).lean(),
      Responsable.find({ cedula: { $in: cedulas } }).lean(),
      Boveda.find({ _id: { $in: vaultIds } }).lean(),
      Responsable.find({ _id: { $in: responsibleIds } }).lean()
      ]);
    existingVaultGroups = groupBy(existingVaults, (item) => item.boveda);
    existingResponsibleGroups = groupBy(existingResponsables, (item) => item.cedula);

    const legacyVaultCodeById = new Map(
      [...vaultGroups.values()]
        .filter((group) => normalizeVault(group[0]).boveda)
        .map((group) => [group[0]._id.toString(), normalizeVault(group[0]).boveda])
    );
    vaultsWithLegacyIds.forEach((item) => {
      if (item.boveda !== legacyVaultCodeById.get(item._id.toString())) {
        conflicts.push(`El ID legado ${item._id} ya está ocupado por otra bóveda.`);
      }
    });

    const legacyCedulaById = new Map(
      [...responsibleGroups.values()]
        .filter((group) => normalizeResponsible(group[0]).cedula)
        .map((group) => [group[0]._id.toString(), normalizeResponsible(group[0]).cedula])
    );
    responsablesWithLegacyIds.forEach((item) => {
      if (item.cedula !== legacyCedulaById.get(item._id.toString())) {
        conflicts.push(`El ID legado ${item._id} ya está ocupado por otro responsable.`);
      }
    });

    existingVaultGroups.forEach((records, code) => {
      if (records.length > 1) {
        conflicts.push(`Ya existen varias bóvedas con el código ${code}.`);
        return;
      }
      if (!sameFields(
        records[0],
        normalizeVault(vaultGroups.get(code)[0]),
        ['boveda', ...vaultFields]
      )) {
        conflicts.push(`La bóveda existente ${code} difiere de los datos por migrar.`);
      }
    });

    existingResponsibleGroups.forEach((records, cedula) => {
      if (records.length > 1) {
        conflicts.push(`Ya existen varios responsables con cédula ${cedula}.`);
        return;
      }
      if (!sameFields(records[0], normalizeResponsible(responsibleGroups.get(cedula)[0]), responsibleFields)) {
        conflicts.push(`El responsable existente con cédula ${cedula} difiere de los datos por migrar.`);
      }
    });

    const existingDifuntos = await Difunto.find({
      _id: { $in: clients.map((client) => client._id) }
    }).lean();
    const existingDifuntosById = new Map(
      existingDifuntos.map((item) => [item._id.toString(), item])
    );
    clients.forEach((client) => {
      const existing = existingDifuntosById.get(client._id.toString());
      if (!existing) return;

      const vaultCode = normalizeVault(client).boveda;
      const cedula = normalizeResponsible(client).cedula;
      const vaultId = existingVaultGroups.get(vaultCode)?.[0]?._id ||
        vaultGroups.get(vaultCode)[0]._id;
      const responsableId = existingResponsibleGroups.get(cedula)?.[0]?._id ||
        responsibleGroups.get(cedula)[0]._id;
      const sameRelations = existing.bovedaId?.toString() === vaultId.toString() &&
        existing.responsableId?.toString() === responsableId.toString();
      const sameDeceased = sameFields(existing, normalizeDeceased(client), deceasedFields);
      if (!sameRelations || !sameDeceased) {
        conflicts.push(`El registro de difunto ${client._id} ya existe con datos o relaciones distintas.`);
      }
    });
  }

  if (conflicts.length) {
    conflicts.forEach((conflict) => console.error(`- ${conflict}`));
    throw new Error('Resuelve los conflictos antes de aplicar la migración; no se modificó ningún registro.');
  }

  const paymentCount = clients.length
    ? await Pago.countDocuments({ codboveda: { $in: clients.map((client) => client._id.toString()) } })
    : 0;
  console.log(`Registros legados revisados: ${clients.length}.`);
  console.log(`Bóvedas: ${vaultGroups.size}; responsables: ${responsibleGroups.size}; difuntos: ${clients.length}.`);
  console.log(`Pagos vinculados a IDs legados: ${paymentCount}.`);

  if (!apply) {
    console.log('Modo de revisión: no se modificó la base de datos. Usa --apply después de revisar y respaldar los datos.');
    return;
  }

  const vaultIds = new Map();
  for (const [code, group] of vaultGroups) {
    if (!code) continue;
    const existing = await Boveda.findOne({ boveda: code }).select('_id').lean();
    const id = existing?._id || group[0]._id;
    const data = normalizeVault(group[0]);
    await Boveda.updateOne(
      { boveda: code },
      { $setOnInsert: { _id: id, ...data } },
      { upsert: true }
    );
    vaultIds.set(code, id);
  }

  const responsibleIds = new Map();
  for (const [cedula, group] of responsibleGroups) {
    if (!cedula) continue;
    const existing = await Responsable.findOne({ cedula }).select('_id').lean();
    const id = existing?._id || group[0]._id;
    const data = normalizeResponsible(group[0]);
    await Responsable.updateOne(
      { cedula },
      { $setOnInsert: { _id: id, ...data } },
      { upsert: true }
    );
    responsibleIds.set(cedula, id);
  }

  for (const client of clients) {
    const vaultId = vaultIds.get(normalizeVault(client).boveda);
    const responsibleId = responsibleIds.get(normalizeResponsible(client).cedula);
    const data = normalizeDeceased(client);
    await Difunto.updateOne(
      { _id: client._id },
      {
        $setOnInsert: {
          _id: client._id,
          bovedaId: vaultId,
          responsableId,
          ...data
        }
      },
      { upsert: true }
    );
    await Pago.updateMany(
      { codboveda: client._id.toString() },
      { $set: { codboveda: vaultId.toString() } }
    );
  }

  console.log('Migración completada. La colección clientes se conservó como respaldo.');
}

if (require.main === module) {
  const apply = process.argv.includes('--apply');
  mongoose.connect(config.db)
    .then(() => migrateClientes({ apply }))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    });
}

module.exports = { migrateClientes };
