import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AdminGuard } from './admin.guard';
import { BoardAccessGuard } from './board-access.guard';

@Module({
  controllers: [AuthController],
  providers: [AdminGuard, BoardAccessGuard],
  exports: [AdminGuard, BoardAccessGuard],
})
export class AuthModule {}
