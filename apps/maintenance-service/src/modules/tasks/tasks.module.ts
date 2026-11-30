import { Module } from "@nestjs/common";
import { TasksController } from "./tasks.controller";
import { TasksService } from "./tasks.service";
import { TicketsModule } from "../tickets/tickets.module";

@Module({
    imports: [TicketsModule],
    controllers: [TasksController],
    providers: [TasksService],
    exports: [TasksService],
}) export class TasksModule {}