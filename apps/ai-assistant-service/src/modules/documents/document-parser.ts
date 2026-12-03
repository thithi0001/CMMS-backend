import * as mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { RawPage } from './text-chunker';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function assertSignature(buffer: Buffer, mimeType: string) {
    const head = buffer.subarray(0, 5).toString('latin1');
    const valid =
        mimeType === 'application/pdf'
            ? head.startsWith('%PDF')
            : mimeType === DOCX
                ? head.startsWith('PK')
                : true;
    if (!valid) {
        throw new Error('Nội dung file không khớp với định dạng khai báo');
    }
}

export async function parseDocument(buffer: Buffer, mimeType: string): Promise<RawPage[]> {
    switch (mimeType) {
        case 'application/pdf':
            return parsePdf(buffer);
        case DOCX: {
            const { value } = await mammoth.extractRawText({ buffer });
            return [{ text: value }];
        }
        case 'text/plain':
            return [{ text: buffer.toString('utf8') }];
        default:
            throw new Error(`Không hỗ trợ định dạng ${mimeType}`);
    }
}

async function parsePdf(buffer: Buffer): Promise<RawPage[]> {
    const parser = new PDFParse({ data: buffer });
    try {
        const result = await parser.getText();
        if (result.pages?.length) {
            return result.pages.map((page: { num: number; text: string }) => ({
                page: page.num,
                text: page.text,
            }));
        }
        return [{ text: result.text }];
    } finally {
        await parser.destroy();
    }
}
