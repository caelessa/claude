const streamifier = require('streamifier');
const cloudinary = require('../config/cloudinary');

/**
 * Sobe um buffer de imagem para o Cloudinary e retorna a URL publica.
 * Usado para persistir as fotos de CRLV/CNH, ja que o disco do servidor
 * (Render, por exemplo) e efemero e nao deve ser usado para guardar arquivos
 * definitivos de um SaaS multi-tenant.
 */
function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (err, result) => {
        if (err) return reject(err);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
}

module.exports = { uploadBufferToCloudinary };
