import { Module } from "@nestjs/common";
import { TasksController } from "./tasks.controller";
import { TasksService } from "./tasks.service";
import { TaskActionsService } from "./task-actions.service";

@Module({
    imports: [],
    controllers: [TasksController],
    providers: [TasksService, TaskActionsService],
    exports: [TasksService, TaskActionsService],
}) export class TasksModule {}