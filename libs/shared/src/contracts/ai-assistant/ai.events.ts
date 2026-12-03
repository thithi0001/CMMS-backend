export interface AiDocumentUploadedPayload {
    documentId: number;
    fileName: string;
    sizeBytes: number;
}

export interface AiDocumentReadyPayload {
    documentId: number;
    fileName: string;
    chunkCount: number;
}

export interface AiDocumentFailedPayload {
    documentId: number;
    fileName: string;
    reason: string;
}

export interface AiQuestionAskedPayload {
    conversationId: number;
    userId: number;
    deviceId?: number;
    ticketId?: number;
    questionLength: number;
    chunkCount: number;
    hadContext: boolean;
}
