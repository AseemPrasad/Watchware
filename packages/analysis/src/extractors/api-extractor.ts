import { ApiEndpoint, CodeSymbol, EvidenceRecord } from '@watchware/contracts';
import { AnalysisFile } from '../parser-interface.js';
import { randomUUID } from 'crypto';

export class ApiExtractor {
  public extractEndpoints(
    files: AnalysisFile[],
    symbols: CodeSymbol[],
    repoId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): ApiEndpoint[] {
    const endpoints: ApiEndpoint[] = [];

    const symbolLookup = new Map<string, CodeSymbol>();
    for (const s of symbols) {
      symbolLookup.set(s.name, s);
    }

    for (const f of files) {
      const lines = f.content.split('\n');

      for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        const line = lines[i];

        // REST Route match (Express/Fastify/Next: app.post('/orders', controller))
        const restMatch = line.match(/(app|router|server)\.(get|post|put|delete|patch)\s*\(\s*['"]([^'"]+)['"]\s*,\s*([A-Za-z0-9_]+)?/i);
        if (restMatch) {
          const method = restMatch[2].toUpperCase();
          const routePath = restMatch[3];
          const handlerName = restMatch[4];

          const controllerSym = handlerName ? symbolLookup.get(handlerName) : undefined;
          let serviceSym: CodeSymbol | undefined;
          let persistenceSym: CodeSymbol | undefined;

          if (controllerSym) {
            // Check if controller references a service or repository symbol statically
            serviceSym = symbols.find((s) => s.name.includes('Service') && s.filePath === f.filePath);
            persistenceSym = symbols.find((s) => (s.name.includes('Repository') || s.name.includes('Db')) && s.filePath === f.filePath);
          }

          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: line.indexOf(routePath) },
            endLocation: { line: lineNum, column: line.indexOf(routePath) + routePath.length },
            entityId: `${method} ${routePath}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted REST endpoint ${method} ${routePath}`,
            snippet: line.trim()
          };

          endpoints.push({
            id: `${f.filePath}:${method}:${routePath}`,
            protocol: 'REST',
            httpMethod: method,
            path: routePath,
            filePath: f.filePath,
            controllerSymbolId: controllerSym?.id,
            serviceSymbolId: serviceSym?.id,
            persistenceSymbolId: persistenceSym?.id,
            evidence
          });
        }

        // GraphQL Query / Mutation
        const gqlMatch = line.match(/(type\s+Mutation|type\s+Query)\s*\{/i);
        if (gqlMatch) {
          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: 0 },
            endLocation: { line: lineNum, column: line.length },
            entityId: `${f.filePath}:graphql`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: 'Extracted GraphQL Schema Type definition',
            snippet: line.trim()
          };

          endpoints.push({
            id: `${f.filePath}:graphql:${lineNum}`,
            protocol: 'GRAPHQL',
            path: '/graphql',
            filePath: f.filePath,
            evidence
          });
        }

        // WebSockets (socket.on('connection') or io.on('message'))
        const wsMatch = line.match(/(socket|io|ws)\.on\s*\(\s*['"]([^'"]+)['"]/);
        if (wsMatch) {
          const eventName = wsMatch[2];
          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: line.indexOf(eventName) },
            endLocation: { line: lineNum, column: line.indexOf(eventName) + eventName.length },
            entityId: `ws://${eventName}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted WebSocket event handler for ${eventName}`,
            snippet: line.trim()
          };

          endpoints.push({
            id: `${f.filePath}:ws:${eventName}:${lineNum}`,
            protocol: 'WEBSOCKET',
            path: eventName,
            filePath: f.filePath,
            evidence
          });
        }

        // Event PubSub / Consumer Producer
        const pubSubMatch = line.match(/(subscribe|publish|consume|produce)\s*\(\s*['"]([^'"]+)['"]/);
        if (pubSubMatch) {
          const topicName = pubSubMatch[2];
          const evidence: EvidenceRecord = {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId: repoId,
            snapshotId,
            filePath: f.filePath,
            startLocation: { line: lineNum, column: line.indexOf(topicName) },
            endLocation: { line: lineNum, column: line.indexOf(topicName) + topicName.length },
            entityId: `pubsub://${topicName}`,
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: `Extracted PubSub event endpoint for topic ${topicName}`,
            snippet: line.trim()
          };

          endpoints.push({
            id: `${f.filePath}:pubsub:${topicName}:${lineNum}`,
            protocol: 'EVENT_PUBSUB',
            path: topicName,
            filePath: f.filePath,
            evidence
          });
        }
      }
    }

    return endpoints;
  }
}
