
import { Injectable } from '@nestjs/common';
import type { ChangedFile } from '../review.service.js';
import {
  SkillLoaderService,
  type ReviewSkill,
} from '../skill-loader/skill-loader.service.js';

export interface PullRequestContext {
  repository: string;
  pullNumber: number;
  title: string;
  description?: string;
}

export interface ReviewContext {
  instructions: string;
  rules: ReviewSkill['rules'];
  outputSchema: ReviewSkill['outputSchema'];
  pullRequest: PullRequestContext;
  changedFiles: ChangedFile[];
}

@Injectable()
export class ReviewContextBuilderService {
  constructor(
    private readonly skillLoaderService: SkillLoaderService,
  ) {}

  async buildContext(
    pullRequest: PullRequestContext,
    changedFiles: ChangedFile[],
  ): Promise<ReviewContext> {
    const skill = await this.skillLoaderService.loadSkill();

    return {
      instructions: skill.instructions,
      rules: skill.rules,
      outputSchema: skill.outputSchema,
      pullRequest,
      changedFiles,
    };
  }
}
