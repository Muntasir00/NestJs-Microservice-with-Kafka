import { Controller, Get } from '@nestjs/common';
import { EventsServiceclearService } from './events-serviceclear.service';

@Controller()
export class EventsServiceclearController {
  constructor(private readonly eventsServiceclearService: EventsServiceclearService) {}

  @Get()
  getHello(): string {
    return this.eventsServiceclearService.getHello();
  }
}
