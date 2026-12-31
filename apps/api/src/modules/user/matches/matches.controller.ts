import { Controller, Req } from '@nestjs/common';
import { Implement, implement } from '@orpc/nest';
import { Public } from '@thallesp/nestjs-better-auth';
import { appContract } from '@product/contract';
import type { RequestWithAuth } from '../../../shared/types/request-with-auth.js';
import { MatchesService } from './matches.service.js';

@Controller()
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Implement(appContract.createMatch)
  createMatch(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.createMatch).handler(async ({ input }) => {
      return this.matchesService.create(user, input);
    });
  }

  @Implement(appContract.listMyMatches)
  listMyMatches(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.listMyMatches).handler(async () => {
      return this.matchesService.listMine(user);
    });
  }

  @Implement(appContract.listLiveMatches)
  listLiveMatches(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.listLiveMatches).handler(async () => {
      return this.matchesService.listLiveForClient(user);
    });
  }

  @Implement(appContract.getPastGroupsSummary)
  getPastGroupsSummary(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.getPastGroupsSummary).handler(async () => {
      return this.matchesService.pastSummary(user);
    });
  }

  @Implement(appContract.previewMatch)
  previewMatch(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.previewMatch).handler(async ({ input }) => {
      return this.matchesService.preview(user, input.token);
    });
  }

  @Public()
  @Implement(appContract.publicPreviewMatch)
  publicPreviewMatch() {
    return implement(appContract.publicPreviewMatch).handler(async ({ input }) => {
      return this.matchesService.publicPreview(input.token, input.purpose ?? 'open');
    });
  }

  @Implement(appContract.joinMatch)
  joinMatch(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.joinMatch).handler(async ({ input }) => {
      return this.matchesService.join(user, input.token);
    });
  }

  @Implement(appContract.getMatch)
  getMatch(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.getMatch).handler(async ({ input }) => {
      return this.matchesService.get(user, input.matchId);
    });
  }

  @Implement(appContract.submitMatchAttempt)
  submitMatchAttempt(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.submitMatchAttempt).handler(async ({ input }) => {
      return this.matchesService.submitAttempt(user, input);
    });
  }

  @Implement(appContract.cancelMatch)
  cancelMatch(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.cancelMatch).handler(async ({ input }) => {
      return this.matchesService.cancel(user, input.matchId);
    });
  }

  @Implement(appContract.reactToMatchMember)
  reactToMatchMember(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.reactToMatchMember).handler(async ({ input }) => {
      return this.matchesService.react(user, input);
    });
  }

  @Implement(appContract.leaveMatch)
  leaveMatch(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.leaveMatch).handler(async ({ input }) => {
      return this.matchesService.leave(user, input.matchId);
    });
  }

  @Implement(appContract.listMatchMemberActivity)
  listMatchMemberActivity(@Req() request: RequestWithAuth) {
    const user = request.user ?? null;
    return implement(appContract.listMatchMemberActivity).handler(async ({ input }) => {
      return this.matchesService.listMemberActivity(user, input.matchId, input.userId);
    });
  }
}
