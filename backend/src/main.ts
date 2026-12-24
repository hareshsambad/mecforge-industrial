import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

// No CORS on purpose: browsers only reach this through the website's own /api address.
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 4000);
}
bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
