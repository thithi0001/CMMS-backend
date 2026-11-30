export const formatQueryV2 = (query: string) =>
  `task: question answering | query: ${query}`;

export const formatDocumentV2 = (text: string, title?: string) =>
  `title: ${title?.trim() || 'none'} | text: ${text}`;
