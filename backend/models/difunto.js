const mongoose = require('mongoose');

const DifuntoSchema = new mongoose.Schema({
  bovedaId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boveda',
    required: [true, 'La bóveda es requerida.']
  },
  responsableId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Responsable',
    required: [true, 'El responsable es requerido.']
  },
  nombre: {
    type: String,
    required: [true, 'El nombre del difunto es requerido.'],
    trim: true
  },
  apellido: {
    type: String,
    required: [true, 'El apellido del difunto es requerido.'],
    trim: true
  },
  fecha: {
    type: Date,
    required: [true, 'La fecha de defunción es requerida.']
  },
  causamuerte: {
    type: String,
    required: [true, 'La causa de muerte es requerida.'],
    trim: true
  },
  certificado: {
    type: String,
    default: ''
  }
});

module.exports = mongoose.model('Difunto', DifuntoSchema);
