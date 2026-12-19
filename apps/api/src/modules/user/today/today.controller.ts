import { Controller, Req } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { appContract } from '@product/contract';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import type { RequestWithAuth } from '../../../shared/types/request-with-auth.js';
import { PoseGateService } from '../../shared-modules/pose-gate/index.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import { MatchesService } from '../matches/index.js';
import { MeService } from '../me/me.service.js';
import { TodayService } from './today.service.js';

@Controller()
export class TodayController {
  constructor(
    private readonly todayService: TodayService,
    private readonly challengesService: ChallengesService,
    private readonly matchesService: MatchesService,
    private readonly meService: MeService,
    private readonly poseGate: PoseGateService,
  ) {}

  @Implement(appContract.getTodayDetails)
  getTodayDetails(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.getTodayDetails).handler(async () => {
      return this.todayService.details(user);
    });
  }

  /**
   * Today's critical path in one auth: profile, due list (materialises), then
   * card details. Me, live groups, and the pose gate run in parallel with the
   * list, so the deck is dealt in its final order on first paint.
   */
  @Implement(appContract.getHomeBootstrap)
  getHomeBootstrap(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.getHomeBootstrap).handler(async () => {
      const [snapshot, liveGroups, poseGate] = await Promise.all([
        this.meService.loadHomeBootstrapSnapshot(user),
        this.matchesService.listLive(user),
        this.poseGate.getPublicMap(),
      ]);
      const [me, { today, details }] = await Promise.all([
        this.meService.getMe(user, snapshot),
        this.listTodayThenDetails(user, snapshot.timeZone, snapshot.membershipActive),
      ]);
      return { me, today, details, liveGroups, poseGate };
    });
  }

  /** Details read the occurrences `listToday` materialises, so they wait for it. */
  private async listTodayThenDetails(
    user: AuthenticatedUser | null,
    timeZone: string,
    membershipActive: boolean,
  ) {
    const today = await this.challengesService.listToday(user, {
      timeZone,
      membershipActive,
    });
    const details = await this.todayService.details(user, new Date(), timeZone);
    return { today, details };
  }
}
