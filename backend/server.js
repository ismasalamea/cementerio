const express = require('express');
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
const config = require('./config/db');
const app = express();

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use('/api/clientes', require('./routes/clientes'));
app.use('/api/bovedas', require('./routes/bovedas'));
app.use('/api/responsables', require('./routes/responsables'));
app.use('/api/difuntos', require('./routes/difuntos'));
app.use('/api/pagos', require('./routes/pagos'));
app.use('/api/configuracion', require('./routes/configuracion'));
app.use('/api/usuarios', require('./routes/usuarios'));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(400).json({ err: err });
});

mongoose.connection.on('error', (error) => {
  console.error(`Error en la base de datos: ${error.message}`);
});

async function startServer() {
  try {
    await mongoose.connect(config.db);
    console.log('Conectado a la base de datos.');

    const port = process.env.PORT || 3000;
    return app.listen(port, () => {
      console.log(`Servidor escuchando en el puerto ${port}.`);
    });
  } catch (error) {
    console.error(`No se pudo iniciar el servidor: ${error.message}`);
    process.exitCode = 1;
    return null;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
