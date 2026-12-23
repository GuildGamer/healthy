import { Controller, Req } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { appContract } from '@product/contract';
import type { RequestWithAuth } from '../../../shared/types/request-with-auth.js';
import { StickersService } from './stickers.service.js';

@Controller()
export class StickersController {
  constructor(private readonly stickers: StickersService) {}

  @Implement(appContract.stickers.book)
  book(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.stickers.book).handler(async () => {
      return this.stickers.book(user);
    });
  }

  @Implement(appContract.stickers.detail)
  detail(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.stickers.detail).handler(async ({ input }) => {
      return this.stickers.detail(user, input.id);
    });
  }

  @Implement(appContract.stickers.pending)
  pending(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.stickers.pending).handler(async () => {
      return this.stickers.pending(user);
    });
  }

  @Implement(appContract.stickers.markSeen)
  markSeen(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.stickers.markSeen).handler(async ({ input }) => {
      return this.stickers.markSeen(user, input.eventIds);
    });
  }

  @Implement(appContract.stickers.personalBest)
  personalBest(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.stickers.personalBest).handler(async ({ input }) => {
      return this.stickers.personalBest(user, input.metric, input.amount);
    });
  }

  @Implement(appContract.stickers.pin)
  pin(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.stickers.pin).handler(async ({ input }) => {
      return this.stickers.pin(user, input.stickerId);
    });
  }
}
