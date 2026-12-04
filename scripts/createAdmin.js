const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const config = require('../config/db');
const Usuario = require('../models/usuarios');

const requiredVariables = [
  'ADMIN_NOMBRE',
  'ADMIN_APELLIDO',
  'ADMIN_CORREO',
  'ADMIN_USUARIO',
  'ADMIN_PASSWORD'
];

const createAdmin = async () => {
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);
  if (missingVariables.length) {
    throw new Error(`Define estas variables en .env antes de crear el administrador: ${missingVariables.join(', ')}`);
  }
  if (process.env.ADMIN_PASSWORD.length < 8) {
    throw new Error('ADMIN_PASSWORD debe tener al menos 8 caracteres.');
  }

  await mongoose.connect(config.db);
  if (await Usuario.exists({ rol: 'admin', estado: { $ne: false } })) {
    throw new Error('Ya existe un administrador activo.');
  }

  const username = process.env.ADMIN_USUARIO.trim();
  let user = await Usuario.findOne({ usuario: username });
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);

  if (!user) {
    user = new Usuario({
      nombre: process.env.ADMIN_NOMBRE,
      apellido: process.env.ADMIN_APELLIDO,
      correo: process.env.ADMIN_CORREO,
      usuario: username,
      contrasena: passwordHash,
      fecha: new Date(),
      estado: true,
      rol: 'admin'
    });
  } else {
    user.nombre = process.env.ADMIN_NOMBRE;
    user.apellido = process.env.ADMIN_APELLIDO;
    user.correo = process.env.ADMIN_CORREO;
    user.contrasena = passwordHash;
    user.estado = true;
    user.rol = 'admin';
  }

  await user.save();
  console.log(`Administrador ${username} listo.`);
};

createAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
