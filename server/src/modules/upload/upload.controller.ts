import { Request, Response, NextFunction } from 'express';
import { UploadService, upload } from './upload.service';
import { asyncHandler, AppError } from '../../middleware/error.middleware';
import { AuthenticatedRequest, ApiResponse } from '../../types';

export class UploadController {
    /**
     * POST /api/upload
     * Upload files
     */
    static uploadFiles = [
        upload.array('files', 10),
        asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
            const files = req.files as Express.Multer.File[];

            if (!files || files.length === 0) {
                const response: ApiResponse = {
                    success: false,
                    error: 'No files uploaded',
                };
                res.status(400).json(response);
                return;
            }

            const uploadedFiles = UploadService.processUploadedFiles(files);

            const response: ApiResponse = {
                success: true,
                data: { files: uploadedFiles },
                message: `${uploadedFiles.length} file(s) uploaded successfully`,
            };

            res.status(200).json(response);
        }),
    ];

    /**
     * POST /api/upload/single
     * Upload a single file
     */
    static uploadSingle = [
        upload.single('file'),
        asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
            const file = req.file;

            if (!file) {
                const response: ApiResponse = {
                    success: false,
                    error: 'No file uploaded',
                };
                res.status(400).json(response);
                return;
            }

            const [uploadedFile] = UploadService.processUploadedFiles([file]);

            const response: ApiResponse = {
                success: true,
                data: { file: uploadedFile },
                message: 'File uploaded successfully',
            };

            res.status(200).json(response);
        }),
    ];

    /**
     * DELETE /api/upload
     * Delete a file
     */
    static deleteFile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const { fileUrl } = req.body;

        if (!fileUrl) {
            const response: ApiResponse = {
                success: false,
                error: 'File URL is required',
            };
            res.status(400).json(response);
            return;
        }

        await UploadService.deleteFile(fileUrl);

        const response: ApiResponse = {
            success: true,
            message: 'File deleted successfully',
        };

        res.status(200).json(response);
    });
}

/**
 * Middleware to process file uploads for messages
 */
export const processMessageFiles = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    upload.array('files', 10)(req, res, (err) => {
        if (err) {
            return next(new AppError(err.message, 400));
        }

        const files = req.files as Express.Multer.File[];
        if (files && files.length > 0) {
            (req as any).uploadedFiles = UploadService.processUploadedFiles(files);
        }

        next();
    });
};

export default UploadController;
