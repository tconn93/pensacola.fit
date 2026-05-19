/**
 * Multer configuration for file uploads.
 * Stores files in memory buffer for upload to S3 / Firebase Storage.
 */
import multer from 'multer';

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'audio/m4a',
      'audio/mp3',
      'audio/wav',
      'audio/mp4',
      'audio/aac',
      'application/pdf',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  },
});

/** Single file upload field: "file" */
export const uploadSingle = upload.single('file');

/** Logo upload field: "logo" */
export const uploadLogo = upload.single('logo');

/** Splash upload field: "splash" */
export const uploadSplash = upload.single('splash');

/** Photo upload field: "photo" */
export const uploadPhoto = upload.single('photo');
