import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module';
import { HealthController } from './health.controller';

@Module({
  imports: [TerminusModule, TypeOrmModule, MediaModule],
  controllers: [HealthController],
})
export class HealthModule {}
