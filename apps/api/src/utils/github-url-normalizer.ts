import { NormalizedGitHubUrl } from '@watchware/contracts';
import { ValidationError } from '@watchware/errors';

export function normalizeGitHubUrl(inputUrl: string, overrideRef?: string): NormalizedGitHubUrl {
  try {
    const url = new URL(inputUrl);
    if (url.hostname !== 'github.com' && url.hostname !== 'www.github.com') {
      throw new ValidationError(`Invalid hostname ${url.hostname}. Only github.com is supported.`);
    }

    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length < 2) {
      throw new ValidationError('Invalid GitHub repository URL format. Must include owner and repository name.');
    }

    const owner = segments[0];
    let repository = segments[1].replace(/\.git$/, '');
    let requestedRef = overrideRef ?? 'main';

    if (segments.length >= 4 && segments[2] === 'tree') {
      requestedRef = overrideRef ?? segments[3];
    }

    const canonicalUrl = `https://github.com/${owner}/${repository}`;

    return {
      owner,
      repository,
      requestedRef,
      canonicalUrl
    };
  } catch (err) {
    if (err instanceof ValidationError) {
      throw err;
    }
    throw new ValidationError(`Failed to parse repository URL: ${inputUrl}`);
  }
}
