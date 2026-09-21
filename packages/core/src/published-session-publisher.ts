import { createHash } from 'crypto';
import {
  PublishedSessionManifest,
  PublishedSessionManifestSchema,
  CanonicalSceneGraph,
  CanonicalLearningModel,
  EvidenceRecord
} from '@watchware/contracts';

export interface PublishSessionInput {
  sessionId: string;
  repositoryUrl: string;
  owner: string;
  repoName: string;
  commitHash: string;
  learningModel: CanonicalLearningModel;
  sceneGraph: CanonicalSceneGraph;
  evidenceList: EvidenceRecord[];
  completenessReport?: any;
}

export class PublishedSessionPublisher {
  /**
   * Compiles an immutable PublishedSessionManifest with content-addressable asset SHA256 hashes.
   */
  public compilePublishedManifest(input: PublishSessionInput): PublishedSessionManifest {
    const publishedAt = new Date().toISOString();

    // 1. Content-Addressable Asset Manifest Generation
    const assetManifest: Record<string, { assetId: string; sha256Checksum: string; mimeType: string; sizeBytes: number; uri: string }> = {};

    // Scene Graph JSON asset
    const sceneGraphJson = JSON.stringify(input.sceneGraph);
    const sceneGraphHash = createHash('sha256').update(sceneGraphJson).digest('hex');
    assetManifest['scene-graph'] = {
      assetId: `asset-sg-${sceneGraphHash.substring(0, 12)}`,
      sha256Checksum: sceneGraphHash,
      mimeType: 'application/json',
      sizeBytes: Buffer.byteLength(sceneGraphJson, 'utf-8'),
      uri: `/api/assets/sha256/${sceneGraphHash}.json`
    };

    // Learning Model JSON asset
    const learningJson = JSON.stringify(input.learningModel);
    const learningHash = createHash('sha256').update(learningJson).digest('hex');
    assetManifest['learning-model'] = {
      assetId: `asset-lm-${learningHash.substring(0, 12)}`,
      sha256Checksum: learningHash,
      mimeType: 'application/json',
      sizeBytes: Buffer.byteLength(learningJson, 'utf-8'),
      uri: `/api/assets/sha256/${learningHash}.json`
    };

    // 2. Build Evidence Indexes
    const evidenceIndexes = (input.evidenceList || []).map((ev) => {
      const item = ev as any;
      return {
        evidenceId: ev.id,
        filePath: item.filePath || item.file || 'unknown',
        startLine: item.lineRange?.startLine || item.startLocation?.line,
        endLine: item.lineRange?.endLine || item.endLocation?.line,
        snippet: ev.snippet || '',
        confidence: ev.confidence || 'VERIFIED'
      };
    });

    // 3. Build Source References
    const fileMap = new Map<string, number>();
    for (const ev of input.evidenceList || []) {
      const p = (ev as any).filePath || (ev as any).file;
      if (p) {
        fileMap.set(p, (fileMap.get(p) || 0) + 1);
      }
    }
    const sourceReferences = Array.from(fileMap.entries()).map(([filePath, count]) => ({
      filePath,
      lineCount: count * 20
    }));

    // 4. Map Chapters & Anticipated Questions
    const chapters = (input.learningModel.chapters || []).map((chap) => {
      const scene = input.sceneGraph.scenes.find((s) => s.title.includes(chap.title) || s.id.includes(chap.id));
      const sceneIds = scene ? [scene.id] : input.sceneGraph.scenes.map((s) => s.id);

      return {
        chapterId: chap.id,
        title: chap.title,
        summary: chap.summary,
        sceneIds,
        anticipatedQuestions: (chap.anticipatedQuestions || []).map((q) => ({
          id: q.id,
          question: q.question,
          answer: q.answer,
          takeaway: `Takeaway: ${q.reasonItMatters}`,
          evidenceRefIds: (q.relatedEvidence || []).map((e) => e.id)
        }))
      };
    });

    const manifest: PublishedSessionManifest = {
      manifestVersion: '1.0',
      sessionId: input.sessionId,
      sessionVersion: '1.0',
      repositoryIdentity: {
        url: input.repositoryUrl,
        owner: input.owner,
        name: input.repoName
      },
      snapshotSha: input.commitHash.length === 40 ? input.commitHash : input.commitHash.padEnd(40, '0'),
      learningModelVersion: '1.0',
      sceneGraphVersion: '1.0',
      rendererVersion: '1.0.0',
      publishedAt,
      assetManifest,
      chapters,
      evidenceIndexes,
      sourceReferences,
      completenessReport: input.completenessReport
    };

    return PublishedSessionManifestSchema.parse(manifest);
  }
}
