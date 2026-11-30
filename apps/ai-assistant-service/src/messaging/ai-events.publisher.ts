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
    }

    documentUploaded(payload: AiDocumentUploadedPayload, actorId: number) {
        this.publish(AI_EVT.DOCUMENT_UPLOADED, payload, actorId);
    }

    documentReady(payload: AiDocumentReadyPayload) {
        this.publish(AI_EVT.DOCUMENT_READY, payload);
    }

    documentFailed(payload: AiDocumentFailedPayload) {
        this.publish(AI_EVT.DOCUMENT_FAILED, payload);
    }

    questionAsked(payload: AiQuestionAskedPayload) {
        this.publish(AI_EVT.QUESTION_ASKED, payload, payload.userId);
    }

    private publish<T>(type: string, data: T, actorId?: number) {
        const event = buildEvent({ type, source: SERVICES.AI_ASSISTANT, data, actorId });
        this.bus.emit(type, event).subscribe({
            error: (error: unknown) => {
                const message = error instanceof Error ? error.message : String(error);
                this.logger.error(`Publish ${type} thất bại: ${message}`);
            },
        });
    }
}
