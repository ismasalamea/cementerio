const mongoose = require('mongoose');

const ConfiguracionSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: 'sistema'
  },
  titulo: {
    type: String,
    required: [true, 'El título del sistema es requerido.'],
    trim: true,
    maxlength: [80, 'El título no puede superar los 80 caracteres.'],
    default: 'Cementerio de Sayausí'
  },
  direccion: {
    type: String,
    trim: true,
    maxlength: [200, 'La dirección no puede superar los 200 caracteres.'],
    default: ''
  },
  telefono: {
    type: String,
    trim: true,
    maxlength: [40, 'El teléfono no puede superar los 40 caracteres.'],
    default: ''
  },
  correo: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [254, 'El correo no puede superar los 254 caracteres.'],
    default: ''
  },
  logoUrl: {
    type: String,
    trim: true,
    maxlength: [2048, 'La dirección del logo no puede superar los 2048 caracteres.'],
    default: ''
  }
}, {
  collection: 'configuracion',
  versionKey: false
});

module.exports = mongoose.model('ConfiguracionSistema', ConfiguracionSchema);
