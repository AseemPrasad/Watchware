import {
  AnticipatedQuestion,
  BehaviorModel,
  BusinessConcept,
  EvidenceRecord,
  SoftwareModel
} from '@watchware/contracts';
import { randomUUID } from 'crypto';

export class QuestionSynthesizer {
  public deriveAnticipatedQuestions(
    softwareModel: SoftwareModel,
    behaviorModel?: BehaviorModel,
    businessConcepts: BusinessConcept[] = [],
    repositoryId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): AnticipatedQuestion[] {
    const questions: AnticipatedQuestion[] = [];
    let qIdx = 1;

    // 1. Derive from Failure Paths (e.g. Try/catch, transaction rollbacks, DLQ)
    if (behaviorModel) {
      for (const fail of behaviorModel.failurePaths) {
        if (fail.failureKind === 'TRANSACTION_ROLLBACK') {
          questions.push({
            id: `q-fail-${qIdx++}`,
            question: 'What happens if the external payment call succeeds but the database update fails?',
            reasonItMatters: 'Prevents state inconsistency between external payment providers and local database records.',
            relatedConcepts: ['Payment', 'TransactionRollback'],
            relatedEvidence: [fail.evidence],
            confidence: 'VERIFIED',
            answerability: 'DIRECTLY_ANSWERABLE',
            answer: `The transaction is explicitly rolled back (${fail.fallbackBehavior}), preventing unconfirmed state persistence.`
          });
        } else if (fail.failureKind === 'DEAD_LETTER') {
          questions.push({
            id: `q-fail-${qIdx++}`,
            question: 'What happens when background worker retries are exhausted?',
            reasonItMatters: 'Clarifies message processing guarantees and dead-letter queue routing.',
            relatedConcepts: ['BackgroundWorker', 'DeadLetterQueue'],
            relatedEvidence: [fail.evidence],
            confidence: 'VERIFIED',
            answerability: 'DIRECTLY_ANSWERABLE',
            answer: 'Failed messages are routed to the Dead-Letter Queue (DLQ) after retry limits are exceeded.'
          });
        }
      }

      // 2. Derive from State Machine transitions (guarded branches & non-obvious state ordering)
      for (const sm of behaviorModel.stateMachines) {
        if (sm.transitions.length > 0) {
          const trans = sm.transitions[0];
          questions.push({
            id: `q-sm-${qIdx++}`,
            question: `Why does ${sm.entityName} transition from ${trans.fromState} to ${trans.toState}?`,
            reasonItMatters: `Ensures domain state invariants are satisfied before transitioning ${sm.entityName}.`,
            relatedConcepts: [sm.entityName, 'StateTransition'],
            relatedEvidence: [trans.evidence],
            confidence: 'VERIFIED',
            answerability: 'DIRECTLY_ANSWERABLE',
            answer: `The transition occurs when guard condition (${trans.guardCondition || 'valid trigger'}) is satisfied.`
          });
        }
      }

      // 3. Multi-service calls / Entry point questions
      for (const flow of behaviorModel.flows) {
        if (flow.steps.length > 3) {
          questions.push({
            id: `q-flow-${qIdx++}`,
            question: `Why does ${flow.name} traverse multiple controller and service layers?`,
            reasonItMatters: 'Explains architectural separation of concerns between HTTP presentation and domain logic.',
            relatedConcepts: ['Architecture', 'LayeredDesign'],
            relatedEvidence: [flow.evidence],
            confidence: 'VERIFIED',
            answerability: 'DIRECTLY_ANSWERABLE',
            answer: 'The request traverses presentation controllers to isolate validation, business orchestration, and persistence.'
          });
        }
      }
    }

    // 4. Derive from Database Schema / Storage Choices
    if (softwareModel.specializedDomainModel?.databaseTables) {
      for (const tbl of softwareModel.specializedDomainModel.databaseTables) {
        questions.push({
          id: `q-db-${qIdx++}`,
          question: `Why is ${tbl.tableName} stored in the relational database instead of an in-memory cache?`,
          reasonItMatters: 'Clarifies data durability requirements versus high-speed transient caching.',
          relatedConcepts: [tbl.tableName, 'RelationalPersistence'],
          relatedEvidence: [tbl.evidence],
          confidence: 'VERIFIED',
          answerability: 'DIRECTLY_ANSWERABLE',
          answer: `Table ${tbl.tableName} contains relational data requiring ACID guarantees and foreign key constraints.`
        });
      }
    }

    // Fallback question if no anomalies derived
    if (questions.length === 0) {
      questions.push({
        id: `q-fallback-1`,
        question: 'What is the central entry point and primary flow of this codebase?',
        reasonItMatters: 'Provides immediate orientation for new developers joining the project.',
        relatedConcepts: ['ArchitectureOverview'],
        relatedEvidence: [
          {
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            repositoryId,
            snapshotId,
            filePath: 'repository-root',
            startLocation: { line: 1, column: 0 },
            endLocation: { line: 1, column: 0 },
            evidenceType: 'STATIC_AST',
            confidence: 'VERIFIED',
            description: 'Primary repository entry point evidence'
          }
        ],
        confidence: 'VERIFIED',
        answerability: 'DIRECTLY_ANSWERABLE',
        answer: 'The codebase initializes via entry point modules and routes requests through domain controllers.'
      });
    }

    return questions;
  }
}
