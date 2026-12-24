import { Controller, Get, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController, SessionGuard } from './auth.js';
import { CONFIG, readConfig } from './config.js';
import { Db } from './db.js';
import { LeadsController } from './leads.js';

@Controller()
class HealthController {
  @Get()
  health() {
    return { ok: true };
  }
}

@Module({
  imports: [JwtModule.register({})],
  controllers: [HealthController, AuthController, LeadsController],
  providers: [Db, SessionGuard, { provide: CONFIG, useFactory: readConfig }],
})
export class AppModule {}
