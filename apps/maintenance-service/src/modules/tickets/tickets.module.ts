import { Module } from "@nestjs/common";
import { TicketsController } from "./tickets.controller";
import { TicketsService } from "./tickets.service";
import { ReRankingTicketJob } from "./re-ranking-ticket.job";

@Module({
    controllers: [TicketsController],
    providers: [TicketsService, ReRankingTicketJob],
    exports: [TicketsService],
}) export class TicketsModule {}