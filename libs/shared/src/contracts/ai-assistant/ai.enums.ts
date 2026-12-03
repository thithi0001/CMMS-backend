export const DocumentStatus = {
    UPLOADING: 'uploading',
    PROCESSING: 'processing',
    READY: 'ready',
    FAILED: 'failed',
} as const;
export type DocumentStatus = (typeof DocumentStatus)[keyof typeof DocumentStatus];

export const MessageRole = {
    USER: 'user',
    ASSISTANT: 'assistant',
} as const;
export type MessageRole = (typeof MessageRole)[keyof typeof MessageRole];
