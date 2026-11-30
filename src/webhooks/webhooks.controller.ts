import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { WebhooksService } from './webhooks.service.js';
import { GithubService } from '../github/github.service.js';
import { ReviewOrchestratorService } from '../review/review-orchestrator/review-orchestrator.service.js';

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    private readonly githubService: GithubService,
    private readonly reviewOrchestrator: ReviewOrchestratorService,
  ) {}

  @Post('github')
  @HttpCode(HttpStatus.OK)
  async handleGitHubWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature: string | undefined,
    @Headers('x-github-event') event: string | undefined,
  ) {
    if (!request.rawBody) {
      throw new BadRequestException('Raw request body is unavailable');
    }

    this.webhooksService.verifySignature(request.rawBody, signature);

    const payload = request.body as
      | {
          action?: string;
          installation?: {
            id?: number;
          };
          repository?: {
            name?: string;
            owner?: {
              login?: string;
            };
          };
          pull_request?: {
            number?: number;
            head?: {
              sha?: string;
            };
          };
        }
      | undefined;

    const action =
      payload && typeof payload === 'object' ? payload.action : undefined;

    const installationId = payload?.installation?.id;
    const owner = payload?.repository?.owner?.login;
    const repo = payload?.repository?.name;
    const pullNumber = payload?.pull_request?.number;

    const supported = this.webhooksService.isSupportedPullRequestEvent(
      event,
      action,
    );

    if (
      supported &&
      (!Number.isSafeInteger(installationId) ||
        !owner ||
        !repo ||
        !Number.isSafeInteger(pullNumber) ||
        pullNumber! <= 0)
    ) {
      throw new BadRequestException('Invalid pull request webhook payload');
    }

    let installationAuthenticated = false;
    let pullRequest: unknown = null;
    let reviewContextPrepared = false;
    let changedFileCount = 0;
    let reviewableFileCount = 0;
    let changedFiles: {
      filename: string;
      status: string;
      additions: number;
      deletions: number;
      changes: number;
      patchAvailable: boolean;
    }[] = [];

    if (supported && installationId !== undefined) {
      pullRequest = await this.githubService.getPullRequest(
        installationId,
        owner!,
        repo!,
        pullNumber!,
      );

      const rawChangedFiles = await this.githubService.getPullRequestFiles(
        installationId,
        owner!,
        repo!,
        pullNumber!,
      );

      const pr = pullRequest as {
        title?: string;
        body?: string | null;
        head?: {
          sha?: string;
        };
      } | null;

      const headSha = pr?.head?.sha;
      const context = await this.reviewOrchestrator.prepareReview(
        {
          repository: `${owner}/${repo}`,
          pullNumber: pullNumber!,
          title: pr?.title ?? '',
          description: pr?.body ?? undefined,
        },
        Array.isArray(rawChangedFiles) ? rawChangedFiles : [],
      );

      const reviewOutput =
        await this.reviewOrchestrator.executePreparedReview(context);

      const comments =
        this.reviewOrchestrator.buildReviewComments(reviewOutput);

      if (comments.length > 0) {
        if (!headSha) {
          throw new Error('Pull request head SHA is unavailable');
        }

        await this.githubService.createPullRequestReview(
          installationId,
          owner!,
          repo!,
          pullNumber!,
          headSha,
          comments,
        );
      }

      installationAuthenticated = true;
      reviewContextPrepared = true;
      reviewableFileCount = context.changedFiles.length;

      changedFileCount = Array.isArray(rawChangedFiles)
        ? rawChangedFiles.length
        : 0;

      changedFiles = context.changedFiles.map((file) => ({
        filename: file.filename,
        status: file.status,
        additions: file.additions,
        deletions: file.deletions,
        changes: file.changes,
        patchAvailable: Boolean(file.patch),
      }));
    }

    const pr = pullRequest as {
      number?: number;
      title?: string;
      state?: string;
      html_url?: string;
    } | null;

    return {
      received: true,
      event: event ?? 'unknown',
      processed: supported,
      installationId: installationId ?? null,
      installationAuthenticated,
      pullRequest: pr
        ? {
            number: pr.number,
            title: pr.title,
            state: pr.state,
            htmlUrl: pr.html_url,
          }
        : null,
      reviewContextPrepared,
      changedFileCount,
      reviewableFileCount,
      changedFiles,
    };
  }
}
