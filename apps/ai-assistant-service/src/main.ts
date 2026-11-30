import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { busServerOptions, QUEUES, RpcErrorFilter } from '@app/shared';
import { AppModule } from './app.module';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);
	const config = app.get(ConfigService);

	app.useGlobalPipes(new ValidationPipe({ 
		whitelist: true, 
		forbidNonWhitelisted: true,
		transform: true, 
	}));
	app.useGlobalFilters(new RpcErrorFilter());
	app.connectMicroservice(
		busServerOptions(config.getOrThrow<string>('RABBITMQ_URL'), QUEUES.AI_ASSISTANT),
		{ inheritAppConfig: true },
	);

	await app.startAllMicroservices();
	await app.init();
	Logger.log(
		`AI-assistant-service listening queue "${QUEUES.AI_ASSISTANT}"`,
		'Bootstrap',
	);
}

bootstrap();
