export type {
  CreateMatchDto,
  ListLiveMatchesDto,
  ListMyMatchesDto,
  PastGroupsSummaryDto,
  MatchBoardDto,
  MatchPreviewDto,
  PublicMatchInvitePreviewDto,
  SubmitMatchAttemptDto,
} from './dto/match.dto.js';
export { MatchesModule } from './matches.module.js';
export { MatchReminderRivalryModule } from './match-reminder-rivalry.module.js';
export { MatchesController } from './matches.controller.js';
export { MatchesService } from './matches.service.js';
export { MATCHES_SERVICE, type PoseContestCreditor } from './matches.tokens.js';
