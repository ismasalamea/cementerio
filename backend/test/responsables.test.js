const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const mongoose = require('mongoose');

const Boveda = require('../models/boveda');
const Responsable = require('../models/responsable');

test('registra un responsable con varias bóvedas y valida las referencias', async (t) => {
  const bovedaIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  const existingBovedas = new Set(bovedaIds.map(String));
  const originalCountDocuments = Boveda.countDocuments;
  const originalSave = Responsable.prototype.save;
  const originalFindById = Responsable.findById;
  let savedResponsable;

  Boveda.countDocuments = async ({ _id }) =>
    _id.$in.filter((id) => existingBovedas.has(id.toString())).length;
  Responsable.prototype.save = async function save() {
    await this.validate();
    savedResponsable = this;
    return this;
  };
  Responsable.findById = () => {
    const query = {
      populate: () => query,
      lean: async () => ({
        ...savedResponsable.toObject(),
        bovedas: savedResponsable.bovedas.map((id) => ({
          _id: id.toString(),
          boveda: `B-${id.toString().slice(-4)}`,
          forma: 'Boveda'
        }))
      })
    };
    return query;
  };

  const app = express();
  app.use(express.json());
  app.use('/api/responsables', require('../routes/responsables'));
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    Boveda.countDocuments = originalCountDocuments;
    Responsable.prototype.save = originalSave;
    Responsable.findById = originalFindById;
  }));
  const url = `http://127.0.0.1:${server.address().port}/api/responsables`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cedula: '0102030405',
      nombre: 'Responsable de prueba',
      direccion: 'Sayausí',
      correo: 'responsable@example.com',
      telefono: '0999999999',
      bovedas: bovedaIds.map(String)
    })
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.deepEqual(body.result.bovedas.map((boveda) => boveda._id), bovedaIds.map(String));

  const invalidResponse = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cedula: '0102030406',
      nombre: 'Responsable inválido',
      direccion: 'Sayausí',
      correo: 'invalido@example.com',
      telefono: '0999999998',
      bovedas: [new mongoose.Types.ObjectId().toString()]
    })
  });
  assert.equal(invalidResponse.status, 400);
});
