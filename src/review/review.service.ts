import { Injectable } from '@nestjs/common';
import {
  ReviewSkill,
  SkillLoaderService,
} from './skill-loader/skill-loader.service.js';

export interface ChangedFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
}

const MAX_PATCH_CHARACTERS = 20_000;

@Injectable()
export class ReviewService {
  constructor(private readonly skillLoaderService: SkillLoaderService) {}

  loadReviewSkill(): Promise<ReviewSkill> {
    return this.skillLoaderService.loadSkill();
  }

  normalizeChangedFiles(files: unknown[]): ChangedFile[] {
    return files.map((file) => {
      const changedFile = file as Record<string, unknown>;

      return {
        filename: String(changedFile.filename ?? ''),
        status: String(changedFile.status ?? 'unknown'),
        additions: Number(changedFile.additions ?? 0),
        deletions: Number(changedFile.deletions ?? 0),
        changes: Number(changedFile.changes ?? 0),
        patch:
          typeof changedFile.patch === 'string' ? changedFile.patch : undefined,
      };
    });
  }

  getReviewableFiles(files: ChangedFile[]): ChangedFile[] {
    return files.filter(
      (file) =>
        typeof file.patch === 'string' &&
        file.patch.trim().length > 0 &&
        this.isPatchWithinLimit(file),
    );
  }

  isPatchWithinLimit(file: ChangedFile): boolean {
    return (
      typeof file.patch === 'string' &&
      file.patch.length <= MAX_PATCH_CHARACTERS
    );
  }

  getChangedLines(patch: string): Set<number> {
    const changedLines = new Set<number>();
    const lines = patch.split('\n');

    let newLineNumber = 0;

    for (const line of lines) {
      if (line.startsWith('@@')) {
        const match = line.match(/\+(\d+)(?:,(\d+))?/);

        if (!match) {
          continue;
        }

        newLineNumber = Number(match[1]);
        continue;
      }

      if (line.startsWith('\\')) {
        continue;
      }

      if (line.startsWith('+')) {
        changedLines.add(newLineNumber);
        newLineNumber++;
        continue;
      }

      if (line.startsWith('-')) {
        continue;
      }

      if (line.startsWith(' ')) {
        newLineNumber++;
      }
    }

    return changedLines;
  }
}
