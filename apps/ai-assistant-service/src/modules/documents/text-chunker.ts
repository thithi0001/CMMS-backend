export interface RawPage {
    page?: number;
    text: string;
}

export interface Chunk {
    index: number;
    pageNumber?: number;
    content: string;
}

const normalize = (text: string) =>
    text
        .replace(/\u0000/g, '')
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

export function chunkPages(
    pages: RawPage[],
    { size, overlap }: { size: number; overlap: number },
): Chunk[] {
    if (size <= 0 || overlap < 0 || overlap >= size) {
        throw new Error('Chunk size phải lớn hơn overlap và overlap không được âm');
    }

    const chunks: Chunk[] = [];
    for (const page of pages) {
        const text = normalize(page.text);
        if (!text) continue;

        let start = 0;
        while (start < text.length) {
            let end = Math.min(start + size, text.length);
            if (end < text.length) {
                const cut = Math.max(text.lastIndexOf('\n', end), text.lastIndexOf('. ', end));
                if (cut > start + size * 0.5) end = cut + 1;
            }
            const content = text.slice(start, end).trim();
            if (content.length >= 30) {
                chunks.push({ index: chunks.length, pageNumber: page.page, content });
            }
            if (end >= text.length) break;
            start = Math.max(end - overlap, start + 1);
        }
    }
    return chunks;
}
