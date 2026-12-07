const mongoose = require('mongoose');

const ResponsableSchema = new mongoose.Schema({
  cedula: {
    type: String,
    required: [true, 'La cédula es requerida.'],
    trim: true
  },
  nombre: {
    type: String,
    required: [true, 'El nombre del responsable es requerido.'],
    trim: true
  },
  direccion: {
    type: String,
    required: [true, 'La dirección es requerida.'],
    trim: true
  },
  correo: {
    type: String,
    required: [true, 'El correo es requerido.'],
    trim: true,
    lowercase: true
  },
  telefono: {
    type: String,
    required: [true, 'El teléfono es requerido.'],
    trim: true
  },
  bovedas: {
    type: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Boveda'
    }],
    default: []
  }
});

ResponsableSchema.index({ cedula: 1 }, { unique: true });

module.exports = mongoose.model('Responsable', ResponsableSchema);
