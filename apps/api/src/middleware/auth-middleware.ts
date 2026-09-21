import { FastifyRequest, FastifyReply } from 'fastify';

export interface AuthenticatedUser {
  id: string;
  email: string;
  githubUsername?: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthenticatedUser;
  }
}

export async function authenticateRequest(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  const devUserId = request.headers['x-user-id'] as string;

  if (devUserId) {
    request.user = {
      id: devUserId,
      email: `${devUserId}@watchware.dev`,
      githubUsername: devUserId
    };
    return;
  }

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    request.user = {
      id: `usr_${token.substring(0, 8)}`,
      email: 'user@watchware.dev',
      githubUsername: 'watchware-user'
    };
    return;
  }

  // Default anonymous/dev user context for unauthenticated endpoints
  request.user = {
    id: 'usr_default',
    email: 'default@watchware.dev',
    githubUsername: 'default-developer'
  };
}
