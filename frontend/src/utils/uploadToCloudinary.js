import request from 'superagent';

const CLOUDINARY_UPLOAD_PRESET = 'certi_sayausi';
const CLOUDINARY_UPLOAD_URL = 'https://api.cloudinary.com/v1_1/curso-node-jism/upload';

function uploadToCloudinary(file) {
  return new Promise((resolve, reject) => {
    request
      .post(CLOUDINARY_UPLOAD_URL)
      .field('upload_preset', CLOUDINARY_UPLOAD_PRESET)
      .field('file', file)
      .end((error, response) => {
        if (error) {
          reject(error);
          return;
        }
        if (!response?.body?.secure_url) {
          reject(new Error('El servicio no devolvió una URL segura para el archivo.'));
          return;
        }
        resolve(response.body.secure_url);
      });
  });
}

export default uploadToCloudinary;
