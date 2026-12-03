import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AI_CMD } from '@app/shared';
import type {
	AskMsg,
	DiagnoseMsg,
	GetConversationMsg,
	ListConversationsMsg,
} from '@app/shared';
import { ChatService } from './chat.service';
import { ConversationsService } from './conversations.service';

@Controller()
export class ChatController {
	constructor(
		private readonly chat: ChatService,
		private readonly conversations: ConversationsService,
	) { }

	@MessagePattern(AI_CMD.ASK)
	ask(@Payload() message: AskMsg) {
		return this.chat.ask(message);
	}

	@MessagePattern(AI_CMD.DIAGNOSE)
	diagnose(@Payload() message: DiagnoseMsg) {
		return this.chat.diagnose(message);
	}

	@MessagePattern(AI_CMD.LIST_CONVERSATIONS)
	list(@Payload() message: ListConversationsMsg) {
		return this.conversations.list(message);
	}

	@MessagePattern(AI_CMD.GET_CONVERSATION)
	get(@Payload() message: GetConversationMsg) {
		return this.conversations.get(message);
	}
}
