export const AI_CMD = {
  REQUEST_DOCUMENT_UPLOAD: 'cmd.ai.request_document_upload',
  CONFIRM_DOCUMENT_UPLOAD: 'cmd.ai.confirm_document_upload',
  LIST_DOCUMENTS: 'cmd.ai.list_documents',
  GET_DOCUMENT: 'cmd.ai.get_document',
  GET_DOCUMENT_DOWNLOAD_URL: 'cmd.ai.get_document_download_url',
  DELETE_DOCUMENT: 'cmd.ai.delete_document',
  REINDEX_DOCUMENT: 'cmd.ai.reindex_document',
  REINDEX_ALL: 'cmd.ai.reindex_all',
  ASK: 'cmd.ai.ask',
  DIAGNOSE: 'cmd.ai.diagnose',
  LIST_CONVERSATIONS: 'cmd.ai.list_conversations',
  GET_CONVERSATION: 'cmd.ai.get_conversation',
  STATS: 'cmd.ai.stats',
} as const;

export const AI_EVT = {
  DOCUMENT_UPLOADED: 'evt.ai.document_uploaded',
  DOCUMENT_READY: 'evt.ai.document_ready',
  DOCUMENT_FAILED: 'evt.ai.document_failed',
  QUESTION_ASKED: 'evt.ai.question_asked',
} as const;
