import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { randomUUID } from 'node:crypto';
import { BUS_EXCHANGE } from '@app/shared';
import { AppModule } from './app.module';
import { RpcToHttpFilter } from './common/filters/rpc-to-http.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    const config = app.get(ConfigService);
    app.set('trust proxy', Number(config.get('TRUST_PROXY', 0)));

    app.setGlobalPrefix('api');
    app.enableCors({
        origin: config.get<string>('CORS_ORIGIN', '*')
    });
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true
        }),
    );
    app.useGlobalFilters(new RpcToHttpFilter());
    app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));

    app.connectMicroservice<MicroserviceOptions>({
        transport: Transport.RMQ,
        options: {
            urls: [config.getOrThrow<string>('RABBITMQ_URL')],
            exchange: BUS_EXCHANGE,
            exchangeType: 'topic',
            wildcards: true,
            queue: `gateway_sse_${randomUUID()}`,
            queueOptions: { exclusive: true, autoDelete: true, durable: false },
            noAck: true,
        },
    });

    const port = Number(config.get('PORT', 3000));
    await app.startAllMicroservices();
    await app.listen(port);
    Logger.log(`api-gateway listen on http://localhost:${port}/api`, 'Bootstrap');
}
bootstrap();
