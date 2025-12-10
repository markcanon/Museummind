import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Ensure branding uploads directory exists
const brandingUploadsDir = path.join(process.cwd(), 'public', 'uploads', 'branding');
if (!fs.existsSync(brandingUploadsDir)) {
  fs.mkdirSync(brandingUploadsDir, { recursive: true });
}

// Ensure documents uploads directory exists
const documentsUploadsDir = path.join(process.cwd(), 'public', 'uploads', 'documents');
if (!fs.existsSync(documentsUploadsDir)) {
  fs.mkdirSync(documentsUploadsDir, { recursive: true });
}

// Configure multer storage for logos
const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, brandingUploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `logo-${uniqueSuffix}${ext}`);
  }
});

// Configure multer storage for documents
const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, documentsUploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `doc-${uniqueSuffix}${ext}`);
  }
});

// File filter - only images for logos
const imageFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

// File filter - documents (PDF, DOCX, TXT, images)
const documentFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp'
  ];
  
  if (allowedMimes.includes(file.mimetype) || file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Unsupported file type. Allowed: PDF, DOCX, TXT, JPG, PNG'));
  }
};

export const uploadLogo = multer({
  storage: logoStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  }
});

export const uploadDocument = multer({
  storage: documentStorage,
  fileFilter: documentFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit for documents
  }
});

// Ensure content modules uploads directory exists
const contentUploadsDir = path.join(process.cwd(), 'public', 'uploads', 'content');
if (!fs.existsSync(contentUploadsDir)) {
  fs.mkdirSync(contentUploadsDir, { recursive: true });
}

// Configure multer storage for content module images
const contentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, contentUploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `content-${uniqueSuffix}${ext}`);
  }
});

export const uploadContentImage = multer({
  storage: contentStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for content images
  }
});

// Ensure collection uploads directory exists
const collectionUploadsDir = path.join(process.cwd(), 'public', 'uploads', 'collections');
if (!fs.existsSync(collectionUploadsDir)) {
  fs.mkdirSync(collectionUploadsDir, { recursive: true });
}

// Configure multer storage for collection images
const collectionStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, collectionUploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `collection-${uniqueSuffix}${ext}`);
  }
});

export const uploadCollectionImage = multer({
  storage: collectionStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for collection images
  }
});
