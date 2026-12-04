const mongoose = require('mongoose');

const BovedaSchema = new mongoose.Schema({
  boveda: {
    type: String,
    required: [true, 'El código de la bóveda es requerido.'],
    trim: true,
    unique: true
  },
  tipo: {
    type: String,
    required: [true, 'El tipo de propiedad es requerido.']
  },
  forma: {
    type: String,
    required: [true, 'La forma del espacio es requerida.']
  },
  estado: {
    type: Boolean,
    default: true,
    required: [true, 'El estado es requerido.']
  },
  valor: {
    type: Number,
    required: [true, 'El valor es requerido.'],
    default: 0
  },
  observacion: {
    type: String,
    default: ''
  }
});

module.exports = mongoose.model('Boveda', BovedaSchema);
