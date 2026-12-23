import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.enableCors();
  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('ShopTrack API')
    .setDescription('The ShopTrack Inventory Management API documentation')
    .setVersion('1.0')
    .addTag('auth', 'Authentication and Initial Setup')
    .addTag('users', 'Staff and Admin Management')
    .addTag('products', 'Inventory & Product Catalog')
    .addTag('sales', 'Sales Tracking & Summaries')
    .addTag('restocks', 'Inventory Restocking & Cost Tracking')
    .addTag('settings', 'Business settings and configuration')
    .addTag('health', 'System Health Check')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`ShopTrack API running on http://localhost:${port}/api`);
}
bootstrap();
