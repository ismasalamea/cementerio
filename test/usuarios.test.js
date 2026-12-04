const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const express = require('express');
const mongoose = require('mongoose');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret';

const Usuario = require('../models/usuarios');
const userId = new mongoose.Types.ObjectId();
const legacyUserId = new mongoose.Types.ObjectId();
const adminPassword = 'admin-password-123';
const legacyPassword = 'legacy-password-123';

const makeUser = (id, fields) => new Usuario({
  _id: id,
  nombre: fields.nombre,
  apellido: fields.apellido,
  correo: fields.correo,
  usuario: fields.usuario,
  contrasena: fields.contrasena,
  fecha: new Date('2026-01-01'),
  estado: true,
  rol: fields.rol
});

test('login, migración de contraseña y CRUD protegido de usuarios', async (t) => {
  const admin = makeUser(userId, {
    nombre: 'Admin',
    apellido: 'Prueba',
    correo: 'admin@example.test',
    usuario: 'admin',
    contrasena: await bcrypt.hash(adminPassword, 4),
    rol: 'admin'
  });
  const legacyUser = makeUser(legacyUserId, {
    nombre: 'Cuenta',
    apellido: 'Antigua',
    correo: 'legacy@example.test',
    usuario: 'legacy',
    contrasena: legacyPassword,
    rol: 'usuario'
  });
  const users = [admin, legacyUser];
  let currentRole = 'admin';
  let createdUser;

  Usuario.findOne = async ({ usuario }) => users.find((user) => user.usuario === usuario) || null;
  Usuario.findById = (id) => {
    const user = users.find((item) => item._id.toString() === id);
    const query = Promise.resolve(user);
    query.select = async () =>
      user ? { _id: user._id, rol: currentRole, estado: user.estado } : null;
    return query;
  };
  Usuario.find = () => ({ sort: async () => users });
  Usuario.exists = async ({ usuario, _id }) => users.some((user) =>
    user.usuario === usuario && (!_id?.$ne || user._id.toString() !== _id.$ne.toString())
  );
  Usuario.prototype.save = async function save() {
    createdUser = this;
    if (!users.some((user) => user._id.toString() === this._id.toString())) {
      users.push(this);
    }
    return this;
  };
  Usuario.prototype.deleteOne = async function deleteOne() {
    const index = users.findIndex((user) => user._id.toString() === this._id.toString());
    if (index >= 0) users.splice(index, 1);
  };

  const app = express();
  app.use(express.json());
  app.use('/api/usuarios', require('../routes/usuarios'));
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/usuarios`;

  const loginResponse = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario: 'admin', contrasena: adminPassword })
  });
  const session = await loginResponse.json();
  assert.equal(loginResponse.status, 200);
  assert.ok(session.token);
  assert.equal(Object.hasOwn(session.user, 'contrasena'), false);

  const unauthorizedResponse = await fetch(baseUrl);
  assert.equal(unauthorizedResponse.status, 401);

  const listResponse = await fetch(baseUrl, {
    headers: { Authorization: `Bearer ${session.token}` }
  });
  assert.equal(listResponse.status, 200);
  assert.equal(Object.hasOwn((await listResponse.json())[0], 'contrasena'), false);

  const createResponse = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      nombre: 'Nuevo',
      apellido: 'Usuario',
      correo: 'nuevo@example.test',
      usuario: 'nuevo',
      contrasena: 'new-password-123',
      fecha: '2026-12-04',
      rol: 'usuario'
    })
  });
  const created = await createResponse.json();
  assert.equal(createResponse.status, 201);
  assert.equal(Object.hasOwn(created.result, 'contrasena'), false);
  assert.equal(await bcrypt.compare('new-password-123', createdUser.contrasena), true);

  const createdId = created.result._id;
  const readResponse = await fetch(`${baseUrl}/${createdId}`, {
    headers: { Authorization: `Bearer ${session.token}` }
  });
  assert.equal(readResponse.status, 200);

  const updateResponse = await fetch(`${baseUrl}/${createdId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${session.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ nombre: 'Nombre actualizado' })
  });
  assert.equal(updateResponse.status, 200);
  assert.equal((await updateResponse.json()).result.nombre, 'Nombre actualizado');

  const deleteResponse = await fetch(`${baseUrl}/${createdId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.token}` }
  });
  assert.equal(deleteResponse.status, 200);
  assert.equal(users.some((user) => user._id.toString() === createdId), false);

  const selfDeleteResponse = await fetch(`${baseUrl}/${userId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.token}` }
  });
  assert.equal(selfDeleteResponse.status, 400);

  currentRole = 'usuario';
  const forbiddenResponse = await fetch(baseUrl, {
    headers: { Authorization: `Bearer ${session.token}` }
  });
  assert.equal(forbiddenResponse.status, 403);

  const legacyResponse = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario: 'legacy', contrasena: legacyPassword })
  });
  assert.equal(legacyResponse.status, 200);
  assert.equal(await bcrypt.compare(legacyPassword, legacyUser.contrasena), true);
});
