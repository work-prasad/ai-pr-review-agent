import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller.js';
import { WebhooksService } from './webhooks.service.js';
import { GithubModule } from '../github/github.module.js';
import { ReviewModule } from '../review/review.module.js';

@Module({
  imports: [GithubModule, ReviewModule],
  controllers: [WebhooksController],
  providers: [WebhooksService],
})
export class WebhooksModule {}