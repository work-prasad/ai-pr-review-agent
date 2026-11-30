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

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhooksService: WebhooksService,
    private readonly githubService: GithubService,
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
    let changedFiles: unknown = null;

    if (supported && installationId !== undefined) {
      pullRequest = await this.githubService.getPullRequest(
        installationId,
        owner!,
        repo!,
        pullNumber!,
      );

      changedFiles = await this.githubService.getPullRequestFiles(
        installationId,
        owner!,
        repo!,
        pullNumber!,
      );

      installationAuthenticated = true;
    }

    const pr = pullRequest as {
      number?: number;
      title?: string;
      state?: string;
      html_url?: string;
    } | null;

    const files = changedFiles as Array<{
      filename?: string;
      status?: string;
      additions?: number;
      deletions?: number;
      changes?: number;
      patch?: string;
    }> | null;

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
      changedFileCount: files?.length ?? 0,
      changedFiles:
        files?.map((file) => ({
          filename: file.filename,
          status: file.status,
          additions: file.additions,
          deletions: file.deletions,
          changes: file.changes,
          patchAvailable: Boolean(file.patch),
        })) ?? null,
    };
  }
}
