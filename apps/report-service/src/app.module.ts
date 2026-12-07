// import { Module } from "@nestjs/common";
// import { ConfigModule } from "@nestjs/config";
// import { PrismaModule } from "./prisma/prisma.module";
// import { MessagingModule } from "./messaging/messaging.module";
// import { NotificationsModule } from "./modules/notifications/notifications.module";

// @Module({
//     imports: [
//         ConfigModule.forRoot({
//             isGlobal: true,
//             envFilePath: ['apps/notification-service/.env', '.env'],
//         }),
//         PrismaModule,
//         MessagingModule,
//         NotificationsModule,
//     ],
// }) export class AppModule {}