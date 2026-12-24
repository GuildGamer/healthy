import { Controller, Req } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { appContract } from '@product/contract';
import type { RequestWithAuth } from '../../../shared/types/request-with-auth.js';
import { BadgesService } from './badges.service.js';

@Controller()
export class BadgesController {
  constructor(private readonly badges: BadgesService) {}

  @Implement(appContract.badges.book)
  book(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.badges.book).handler(async () => {
      return this.badges.book(user);
    });
  }

  @Implement(appContract.badges.detail)
  detail(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.badges.detail).handler(async ({ input }) => {
      return this.badges.detail(user, input.id);
    });
  }

  @Implement(appContract.badges.pending)
  pending(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.badges.pending).handler(async () => {
      return this.badges.pending(user);
    });
  }

  @Implement(appContract.badges.markSeen)
  markSeen(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.badges.markSeen).handler(async ({ input }) => {
      return this.badges.markSeen(user, input.eventIds);
    });
  }

  @Implement(appContract.badges.personalBest)
  personalBest(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.badges.personalBest).handler(async ({ input }) => {
      return this.badges.personalBest(user, input.metric, input.amount);
    });
  }

  @Implement(appContract.badges.pin)
  pin(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.badges.pin).handler(async ({ input }) => {
      return this.badges.pin(user, input.badgeId);
    });
  }
}
