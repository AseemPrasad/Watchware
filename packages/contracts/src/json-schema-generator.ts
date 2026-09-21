import { zodToJsonSchema } from 'zod-to-json-schema';
import { RepositorySchema, RepositorySnapshotSchema } from './repository.js';
import { AnalysisJobSchema, AnalysisStageSchema, ArtifactSchema } from './job.js';
import { EvidenceRecordSchema } from './evidence.js';
import { SoftwareEntitySchema, SoftwareRelationshipSchema } from './software.js';
import { BehaviorFlowSchema, BehaviorStepSchema, StateTransitionSchema } from './behavior.js';
import {
  BusinessConceptSchema,
  LearningModelSchema,
  LearningConceptSchema,
  ChapterSchema,
  QuestionSchema,
  AnswerSchema
} from './learning.js';
import { SceneSchema, AssetSchema } from './scene.js';
import { SessionSchema } from './session.js';
import { NotificationSchema } from './notification.js';

export function generateJsonSchemas() {
  return {
    Repository: zodToJsonSchema(RepositorySchema, 'Repository'),
    RepositorySnapshot: zodToJsonSchema(RepositorySnapshotSchema, 'RepositorySnapshot'),
    AnalysisJob: zodToJsonSchema(AnalysisJobSchema, 'AnalysisJob'),
    AnalysisStage: zodToJsonSchema(AnalysisStageSchema, 'AnalysisStage'),
    Artifact: zodToJsonSchema(ArtifactSchema, 'Artifact'),
    EvidenceRecord: zodToJsonSchema(EvidenceRecordSchema, 'EvidenceRecord'),
    SoftwareEntity: zodToJsonSchema(SoftwareEntitySchema, 'SoftwareEntity'),
    SoftwareRelationship: zodToJsonSchema(SoftwareRelationshipSchema, 'SoftwareRelationship'),
    BehaviorFlow: zodToJsonSchema(BehaviorFlowSchema, 'BehaviorFlow'),
    BehaviorStep: zodToJsonSchema(BehaviorStepSchema, 'BehaviorStep'),
    StateTransition: zodToJsonSchema(StateTransitionSchema, 'StateTransition'),
    BusinessConcept: zodToJsonSchema(BusinessConceptSchema, 'BusinessConcept'),
    LearningModel: zodToJsonSchema(LearningModelSchema, 'LearningModel'),
    LearningConcept: zodToJsonSchema(LearningConceptSchema, 'LearningConcept'),
    Chapter: zodToJsonSchema(ChapterSchema, 'Chapter'),
    Question: zodToJsonSchema(QuestionSchema, 'Question'),
    Answer: zodToJsonSchema(AnswerSchema, 'Answer'),
    Scene: zodToJsonSchema(SceneSchema, 'Scene'),
    Asset: zodToJsonSchema(AssetSchema, 'Asset'),
    Notification: zodToJsonSchema(NotificationSchema, 'Notification'),
    Session: zodToJsonSchema(SessionSchema, 'Session')
  };
}
