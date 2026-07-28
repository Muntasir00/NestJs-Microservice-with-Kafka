import { Module } from '@nestjs/common';
import { TicketsServiceController } from './tickets-service.controller';
import { TicketsServiceService } from './tickets-service.service';
import { KafkaModule } from '@app/kafka';
import { DatabaseModule } from '@app/database';
import { HealthModule } from '@app/common';

@Module({
  imports: [
    KafkaModule.register('tickets-service-group'),
    HealthModule,
    DatabaseModule,
  ],
  controllers: [TicketsServiceController],
  providers: [TicketsServiceService],
})
export class TicketsServiceModule {}
