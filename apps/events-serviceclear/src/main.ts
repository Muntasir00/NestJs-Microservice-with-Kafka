import { NestFactory } from '@nestjs/core';
import { EventsServiceclearModule } from './events-serviceclear.module';

async function bootstrap() {
  const app = await NestFactory.create(EventsServiceclearModule);
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
