const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  db: process.env.DB || 'mongodb://127.0.0.1:27017/mern-crud'
};
