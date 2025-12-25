import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../../config/env';
import { UploadedFile } from '../../types';
import { getMimeCategory } from '../../utils/helpers';

// Ensure upload directory exists
const uploadDir = path.resolve(env.upload.uploadDir);
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const category = getMimeCategory(file.mimetype);
        const categoryDir = path.join(uploadDir, category);

        if (!fs.existsSync(categoryDir)) {
            fs.mkdirSync(categoryDir, { recursive: true });
        }

        cb(null, categoryDir);
    },
    filename: (req, file, cb) => {
        const uniqueId = uuidv4();
        const ext = path.extname(file.originalname);
        cb(null, `${uniqueId}${ext}`);
    },
});

// File filter
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Allow common file types
    const allowedMimeTypes = [
        // Images
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/svg+xml',
        // Videos
        'video/mp4',
        'video/webm',
        'video/ogg',
        'video/quicktime',
        // Audio
        'audio/mpeg',
        'audio/wav',
        'audio/ogg',
        'audio/webm',
        // Documents
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        // Archives
        'application/zip',
        'application/x-rar-compressed',
        'application/x-7z-compressed',
        // Text
        'text/plain',
        'text/csv',
        'application/json',
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
};

// Multer upload instance
export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: env.upload.maxFileSize,
        files: 10, // Max 10 files per request
    },
});

export class UploadService {
    /**
     * Process uploaded files and return file info
     */
    static processUploadedFiles(files: Express.Multer.File[]): UploadedFile[] {
        return files.map((file) => {
            const category = getMimeCategory(file.mimetype);
            const relativePath = path.join(category, file.filename);

            return {
                url: `/uploads/${relativePath.replace(/\\/g, '/')}`,
                name: file.originalname,
                type: category.toUpperCase(),
                size: file.size,
                mimeType: file.mimetype,
            };
        });
    }

    /**
     * Delete a file
     */
    static async deleteFile(fileUrl: string): Promise<void> {
        const filePath = path.join(uploadDir, fileUrl.replace('/uploads/', ''));

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    }

    /**
     * Get file path from URL
     */
    static getFilePath(fileUrl: string): string {
        return path.join(uploadDir, fileUrl.replace('/uploads/', ''));
    }
}

export default UploadService;
