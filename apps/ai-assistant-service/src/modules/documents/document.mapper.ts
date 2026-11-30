import type { DocumentView } from '@app/shared';
import type { documents as DocumentRow } from '../../prisma/generated/client';

export function toDocumentView(document: DocumentRow): DocumentView {
  return {
    id: document.id,
    title: document.title,
    fileName: document.file_name,
    mimeType: document.mime_type,
    sizeBytes: document.size_bytes,
    status: document.status,
    errorMessage: document.error_message,
    deviceType: document.device_type,
    manufacturer: document.manufacturer,
    deviceModel: document.device_model,
    chunkCount: document.chunk_count,
    uploadedBy: document.uploaded_by,
    createdAt: document.created_at.toISOString(),
    updatedAt: document.updated_at.toISOString(),
  };
}
