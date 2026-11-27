import {
  BehaviorModel,
  BusinessConcept,
  EvidenceRecord,
  SoftwareModel
} from '@watchware/contracts';
import { SemanticProvider } from './provider-interface.js';
import { MockSemanticProvider } from './mock-semantic-provider.js';
import { randomUUID } from 'crypto';

export class SemanticCompiler {
  constructor(private provider: SemanticProvider = new MockSemanticProvider()) {}

  public async compileBusinessConcepts(
    softwareModel: SoftwareModel,
    behaviorModel?: BehaviorModel,
    repositoryId: string = '00000000-0000-0000-0000-000000000000',
    snapshotId: string = '00000000-0000-0000-0000-000000000001'
  ): Promise<BusinessConcept[]> {
    const structuredInput = {
      repositoryUrl: softwareModel.repositoryUrl,
      modulesCount: softwareModel.modules.length,
      dependenciesCount: softwareModel.dependencies.length,
      apiEndpoints: softwareModel.specializedDomainModel?.apiEndpoints || [],
      databaseTables: softwareModel.specializedDomainModel?.databaseTables || [],
      flows: behaviorModel?.flows || []
    };

    const response = await this.provider.synthesize({
      task: 'SYNTHESIZE_CONCEPTS',
      structuredInput,
      promptVersion: '1.0.0',
      timeoutMs: 30000,
      maxTokens: 2048
    });

    const concepts: BusinessConcept[] = [];
    const resultObj = response.result as any;

    if (resultObj && Array.isArray(resultObj.concepts)) {
      for (const raw of resultObj.concepts) {
        // Find matching technical evidence in software or behavior model
        const relatedSym = softwareModel.modules
          .flatMap((m: any) => m.symbols)
          .find((s: any) => s.name.toLowerCase() === raw.name.toLowerCase() || raw.description.includes(s.name));

        const evidence: EvidenceRecord[] = [];
        if (relatedSym) {
          evidence.push(relatedSym.evidence);
        } else if (softwareModel.modules.length > 0) {
          evidence.push(softwareModel.modules[0].evidence);
        }

        concepts.push({
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: randomUUID(),
          snapshotId,
          domainName: raw.name,
          description: raw.description,
          relatedEntities: raw.relatedEntities || (relatedSym ? [relatedSym.id] : []),
          relatedFlows: raw.relatedFlows || (behaviorModel?.flows[0] ? [behaviorModel.flows[0].id] : []),
          evidence,
          confidence: evidence.length > 0 ? 'VERIFIED' : 'INFERRED'
        });
      }
    }

    // Fallback evidence-grounded generation if no LLM concepts returned
    if (concepts.length === 0) {
      if (softwareModel.specializedDomainModel?.databaseTables && softwareModel.specializedDomainModel.databaseTables.length > 0) {
        for (const tbl of softwareModel.specializedDomainModel.databaseTables) {
          concepts.push({
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            snapshotId,
            domainName: tbl.tableName,
            description: `${tbl.tableName} appears to represent a domain entity because it is persisted in the ${tbl.tableName} database table.`,
            relatedEntities: [tbl.tableName],
            relatedFlows: [],
            evidence: [tbl.evidence],
            confidence: 'VERIFIED'
          });
        }
      } else if (softwareModel.modules && softwareModel.modules.length > 0) {
        // Fallback for stateless / frontend / CLI apps: synthesize concepts from top modules
        for (const mod of softwareModel.modules.slice(0, 5)) {
          concepts.push({
            schemaVersion: '1.0',
            createdAt: new Date().toISOString(),
            id: randomUUID(),
            snapshotId,
            domainName: mod.name,
            description: `${mod.name} is a core software module providing application logic and services.`,
            relatedEntities: mod.symbols.map((s: any) => s.id),
            relatedFlows: [],
            evidence: [mod.evidence],
            confidence: 'INFERRED'
          });
        }
      }
    }

    return concepts;
  }
}
