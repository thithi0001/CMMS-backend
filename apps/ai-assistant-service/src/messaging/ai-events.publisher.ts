import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
    AI_EVT,
    AiDocumentFailedPayload,
    AiDocumentReadyPayload,
    AiDocumentUploadedPayload,
    AiQuestionAskedPayload,
    buildEvent,
    BUS_CLIENT,
    SERVICES,
} from '@app/shared';

@Injectable()
export class AiEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(AiEventsPublisher.name);

    constructor(@Inject(BUS_CLIENT) private readonly bus: ClientProxy) { }

    async onApplicationBootstrap() {
        await this.bus.connect();
        this.logger.log('Đã kết nối message bus');
    }

    documentUploaded(payload: AiDocumentUploadedPayload, actor: JwtPayload) {
        this.publish(AI_EVT.DOCUMENT_UPLOADED, payload, actor);
    }

    documentReady(payload: AiDocumentReadyPayload) {
        this.publish(AI_EVT.DOCUMENT_READY, payload);
    }

    documentFailed(payload: AiDocumentFailedPayload) {
        this.publish(AI_EVT.DOCUMENT_FAILED, payload);
    }

    questionAsked(payload: AiQuestionAskedPayload, actor: JwtPayload) {
        this.publish(AI_EVT.QUESTION_ASKED, payload, actor);
    }

    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ type, source: SERVICES.AI_ASSISTANT, data, actor });
        this.bus.emit(type, event).subscribe({
            complete: () => {
                this.logger.log(`Đã phát event ${type}`);
            },
            error: (error: unknown) => {
                const message = error instanceof Error ? error.message : String(error);
                this.logger.error(`Publish ${type} thất bại: ${message}`);
            },
        });
    }
}
