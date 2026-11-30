import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { App } from '@octokit/app';
import { readFileSync } from 'node:fs';

export interface PullRequestReviewComment {
  path: string;
  body: string;
  line: number;
  startLine?: number;
}

@Injectable()
export class GithubService {
  private readonly githubApp: App;

  constructor(private readonly configService: ConfigService) {
    const appId = Number(
      this.configService.getOrThrow<string>('GITHUB_APP_ID'),
    );

    if (!Number.isInteger(appId) || appId <= 0) {
      throw new Error('GITHUB_APP_ID must be a valid positive integer');
    }

    const privateKeyPath = this.configService.getOrThrow<string>(
      'GITHUB_PRIVATE_KEY_PATH',
    );

    const privateKey = readFileSync(privateKeyPath, 'utf8');

    this.githubApp = new App({
      appId,
      privateKey,
    });
  }

  getApp(): App {
    return this.githubApp;
  }

  getInstallationOctokit(
    installationId: number,
  ): ReturnType<App['getInstallationOctokit']> {
    if (!Number.isSafeInteger(installationId) || installationId <= 0) {
      throw new Error('Installation ID must be a valid positive integer');
    }

    return this.githubApp.getInstallationOctokit(installationId);
  }

  async getPullRequest(
    installationId: number,
    owner: string,
    repo: string,
    pullNumber: number,
  ) {
    const octokit = await this.getInstallationOctokit(installationId);

    const response = await octokit.request(
      'GET /repos/{owner}/{repo}/pulls/{pull_number}',
      {
        owner,
        repo,
        pull_number: pullNumber,
      },
    );

    return response.data;
  }

  async getPullRequestFiles(
    installationId: number,
    owner: string,
    repo: string,
    pullNumber: number,
  ): Promise<unknown[]> {
    const octokit = await this.getInstallationOctokit(installationId);

    const files: unknown[] = [];
    let page = 1;

    while (true) {
      const response = await octokit.request(
        'GET /repos/{owner}/{repo}/pulls/{pull_number}/files',
        {
          owner,
          repo,
          pull_number: pullNumber,
          per_page: 100,
          page,
        },
      );

      files.push(...response.data);

      if (response.data.length < 100) {
        break;
      }

      page++;
    }

    return files;
  }

  async createPullRequestReview(
    installationId: number,
    owner: string,
    repo: string,
    pullNumber: number,
    commitId: string,
    comments: PullRequestReviewComment[],
  ): Promise<unknown> {
    if (comments.length === 0) {
      return null;
    }

    const octokit = await this.getInstallationOctokit(installationId);

    return octokit.request(
      'POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews',
      {
        owner,
        repo,
        pull_number: pullNumber,
        commit_id: commitId,
        event: 'COMMENT',
        comments: comments.map((comment) => ({
          path: comment.path,
          body: comment.body,
          line: comment.line,
          side: 'RIGHT',
          ...(comment.startLine !== undefined
            ? {
                start_line: comment.startLine,
                start_side: 'RIGHT',
              }
            : {}),
        })),
      },
    );
  }
}
