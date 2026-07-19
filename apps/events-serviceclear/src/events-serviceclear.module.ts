import { Module } from '@nestjs/common';
import { EventsServiceclearController } from './events-serviceclear.controller';
import { EventsServiceclearService } from './events-serviceclear.service';

@Module({
  imports: [],
  controllers: [EventsServiceclearController],
  providers: [EventsServiceclearService],
})
export class EventsServiceclearModule {}
