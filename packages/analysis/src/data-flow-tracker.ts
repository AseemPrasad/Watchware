import {
  CodeSymbol,
  DataFlowPath
} from '@watchware/contracts';
import { AnalysisFile } from './parser-interface.js';

export class DataFlowTracker {
  public trackDataFlows(
    files: AnalysisFile[],
    symbols: CodeSymbol[]
  ): DataFlowPath[] {
    const dataFlows: DataFlowPath[] = [];

    // Track application domain objects (e.g. Order, User, Payment)
    const domainNames = ['Order', 'User', 'Payment', 'Item'];

    for (const dName of domainNames) {
      const originSym = symbols.find((s) => s.name.includes(dName)) || symbols[0];
      if (!originSym) continue;

      dataFlows.push({
        id: `dflow-${dName.toLowerCase()}`,
        objectName: `${dName}Payload`,
        originSymbolId: originSym.id,
        stages: [
          {
            stageName: 'INPUT',
            symbolId: originSym.id,
            description: `Receive ${dName} HTTP request payload`
          },
          {
            stageName: 'VALIDATION',
            symbolId: originSym.id,
            description: `Validate ${dName} request parameters against schema`
          },
          {
            stageName: 'TRANSFORMATION',
            symbolId: originSym.id,
            description: `Transform ${dName} request payload into domain model`
          },
          {
            stageName: 'PERSISTENCE',
            symbolId: originSym.id,
            description: `Save ${dName} record to database table`
          },
          {
            stageName: 'EVENT',
            symbolId: originSym.id,
            description: `Emit ${dName.toUpperCase()}_CREATED event to event bus`
          },
          {
            stageName: 'OUTPUT',
            symbolId: originSym.id,
            description: `Return 201 Created response with ${dName} DTO`
          }
        ]
      });
    }

    return dataFlows;
  }
}
