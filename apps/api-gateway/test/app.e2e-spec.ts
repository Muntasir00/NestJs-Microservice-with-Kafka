import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageRedis } from '../src/throttler-storage-redis';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const throttlerStorageMock: ThrottlerStorage = {
      increment: jest.fn().mockResolvedValue({
        totalHits: 1,
        timeToExpire: 60000,
        isBlocked: false,
        timeToBlockExpire: 0,
      }),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ThrottlerStorageRedis)
      .useValue(throttlerStorageMock)
      .overrideProvider(ThrottlerStorage)
      .useValue(throttlerStorageMock)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('API Gateway is running on PORT 3000');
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
