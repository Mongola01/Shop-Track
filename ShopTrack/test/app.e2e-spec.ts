import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.setGlobalPrefix('api/v1');

    await app.init();
  });

  it('/api/v1/auth/status (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/v1/auth/status')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('setupCompleted');
        expect(res.body).toHaveProperty('adminCount');
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
