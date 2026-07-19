import { Test, TestingModule } from '@nestjs/testing';
import { EventsServiceclearController } from './events-serviceclear.controller';
import { EventsServiceclearService } from './events-serviceclear.service';

describe('EventsServiceclearController', () => {
  let eventsServiceclearController: EventsServiceclearController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [EventsServiceclearController],
      providers: [EventsServiceclearService],
    }).compile();

    eventsServiceclearController = app.get<EventsServiceclearController>(EventsServiceclearController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(eventsServiceclearController.getHello()).toBe('Hello World!');
    });
  });
});
