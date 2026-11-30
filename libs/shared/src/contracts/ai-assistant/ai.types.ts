import { UploadTicket } from '../storage/storage.types';

export type AiDocumentStatus = 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';

export interface DocumentView {
  id: number;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: AiDocumentStatus;
  errorMessage: string | null;
  deviceType: string | null;
  manufacturer: string | null;
  deviceModel: string | null;
  chunkCount: number;
  uploadedBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentUploadTicket extends UploadTicket {
  documentId: number;
}

export interface AiSource {
  index: number;
  documentId: number;
  title: string;
  fileName: string;
  page: number | null;
  snippet: string;
  score: number;
}

export interface AskResult {
  conversationId: number;
  answer: string;
  sources: AiSource[];
  queries: string[];
  context: {
    hasDevice: boolean;
    hasTicket: boolean;
    historyCount: number;
    warnings: string[];
  };
}

export interface ConversationView {
  id: number;
  title: string | null;
  deviceId: number | null;
  ticketId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageView {
  id: number;
  role: 'USER' | 'ASSISTANT';
  content: string;
  sources: AiSource[] | null;
  createdAt: string;
}

export interface ConversationDetail extends ConversationView {
  messages: MessageView[];
}

export interface AiStats {
  documents: number;
  readyDocuments: number;
  chunks: number;
  conversations: number;
}
