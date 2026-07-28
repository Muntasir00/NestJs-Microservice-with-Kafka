import { Module } from '@nestjs/common';
import { EventsServiceController } from './events-service.controller';
import { EventsServiceService } from './events-service.service';
import { KafkaModule } from '@app/kafka/kafka.module';
import { DatabaseModule } from '@app/database/database.module';
import { HealthModule } from '@app/common';

@Module({
  imports: [
    KafkaModule.register('events-service-group'),
    HealthModule,
    DatabaseModule,
  ],
  controllers: [EventsServiceController],
  providers: [EventsServiceService],
})
export class EventsServiceModule {}
