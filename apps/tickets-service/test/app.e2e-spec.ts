import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TicketsServiceModule } from './../src/tickets-service.module';
import { DatabaseService } from '@app/database';
import { KAFKA_SERVICE } from '@app/kafka';

describe('TicketsServiceController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TicketsServiceModule],
    })
      .overrideProvider(DatabaseService)
      .useValue({ db: {} })
      .overrideProvider(KAFKA_SERVICE)
      .useValue({ connect: jest.fn(), emit: jest.fn() })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual(
          expect.objectContaining({
            status: 'ok',
            service: expect.any(String),
            environment: expect.any(String),
            uptimeSeconds: expect.any(Number),
            timestamp: expect.any(String),
          }),
        );
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
