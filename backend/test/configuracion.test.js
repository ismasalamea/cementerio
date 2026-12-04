const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const mongoose = require('mongoose');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret';

const Configuracion = require('../models/configuracion');
const Usuario = require('../models/usuarios');
const { createAccessToken } = require('../middleware/userAuth');

test('consulta pública del título y actualización protegida por rol de administrador', async (t) => {
  const adminId = new mongoose.Types.ObjectId();
  let configuration = null;
  let currentRole = 'admin';
  Configuracion.findById = () => ({
    lean: async () => configuration
  });
  Configuracion.findByIdAndUpdate = async (_id, update) => {
    configuration = { ...configuration, ...update.$set };
    return configuration;
  };
  Usuario.findById = (id) => {
    const query = Promise.resolve(id === adminId.toString()
      ? { _id: adminId, rol: currentRole, estado: true }
      : null);
    query.select = async () => (id === adminId.toString()
      ? { _id: adminId, rol: currentRole, estado: true }
      : null);
    return query;
  };

  const app = express();
  app.use(express.json());
  app.use('/api/configuracion', require('../routes/configuracion'));
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const url = `http://127.0.0.1:${server.address().port}/api/configuracion`;
  const adminToken = createAccessToken(adminId.toString());

  const defaultResponse = await fetch(url);
  assert.equal(defaultResponse.status, 200);
  assert.deepEqual(await defaultResponse.json(), {
    titulo: 'Cementerio de Sayausí',
    direccion: '',
    telefono: '',
    correo: '',
    logoUrl: ''
  });

  const unauthorizedResponse = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titulo: 'Nuevo nombre' })
  });
  assert.equal(unauthorizedResponse.status, 401);

  const updateResponse = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      titulo: '  Cementerio Municipal  ',
      direccion: 'Calle Principal 123',
      telefono: '072345678',
      correo: 'contacto@example.com',
      logoUrl: 'https://res.cloudinary.com/demo/logo.png'
    })
  });
  assert.equal(updateResponse.status, 200);
  assert.deepEqual((await updateResponse.json()).result, {
    titulo: 'Cementerio Municipal',
    direccion: 'Calle Principal 123',
    telefono: '072345678',
    correo: 'contacto@example.com',
    logoUrl: 'https://res.cloudinary.com/demo/logo.png'
  });

  const savedConfigResponse = await fetch(url);
  assert.equal((await savedConfigResponse.json()).correo, 'contacto@example.com');

  const emptyTitleResponse = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ titulo: '   ' })
  });
  assert.equal(emptyTitleResponse.status, 400);
  assert.equal(configuration.titulo, 'Cementerio Municipal');

  const invalidLogoResponse = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      titulo: 'Cementerio Municipal',
      logoUrl: 'javascript:alert(1)'
    })
  });
  assert.equal(invalidLogoResponse.status, 400);
  assert.equal(configuration.logoUrl, 'https://res.cloudinary.com/demo/logo.png');

  currentRole = 'usuario';
  const forbiddenResponse = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ titulo: 'No permitido' })
  });
  assert.equal(forbiddenResponse.status, 403);
  assert.equal(configuration.titulo, 'Cementerio Municipal');
});
