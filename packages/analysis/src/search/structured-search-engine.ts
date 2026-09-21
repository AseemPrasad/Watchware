import {
  SoftwareModel,
  BehaviorModel,
  LearningModel,
  CanonicalSceneGraph,
  StructuredSearchQuery,
  StructuredSearchResponse,
  StructuredSearchResultItem,
  SearchCategory,
  CodeSymbol
} from '@watchware/contracts';

export class StructuredSearchEngine {
  public search(
    query: StructuredSearchQuery,
    indexData: {
      softwareModel: SoftwareModel;
      behaviorModel?: BehaviorModel;
      learningModel?: LearningModel;
      sceneGraph?: CanonicalSceneGraph;
    }
  ): StructuredSearchResponse {
    const term = query.query.toLowerCase().trim();
    const results: StructuredSearchResultItem[] = [];
    const limit = query.limit || 20;

    const allowedCategories = new Set<SearchCategory>(query.categories || [
      'SYMBOL', 'FILE', 'SERVICE', 'API', 'TABLE', 'EVENT', 'FLOW', 'CONCEPT', 'QUESTION'
    ]);

    const allSymbols: CodeSymbol[] = indexData.softwareModel.modules.flatMap(m => m.symbols || []);

    // 1. Search Symbols
    if (allowedCategories.has('SYMBOL')) {
      for (const sym of allSymbols) {
        const qName = sym.qualifiedName || sym.name;
        if (sym.name.toLowerCase().includes(term) || qName.toLowerCase().includes(term)) {
          const rels = (indexData.softwareModel.dependencies || [])
            .filter(d => d.sourceSymbolId === sym.id || d.targetSymbolId === sym.id)
            .slice(0, 3)
            .map(d => ({ type: d.edgeType, targetTitle: d.targetSymbolId === sym.id ? d.sourceSymbolId : d.targetSymbolId }));

          results.push({
            id: `search-sym-${sym.id}`,
            category: 'SYMBOL',
            title: qName,
            snippet: `${sym.kind} ${sym.name} in ${sym.filePath}`,
            score: sym.name.toLowerCase() === term ? 1.0 : 0.8,
            entityId: sym.id,
            filePath: sym.filePath,
            relationships: rels,
            evidence: [{ filePath: sym.filePath, snippet: `${sym.kind} ${sym.name}` }],
            relevantChapterId: this.findChapterForEntity(sym.id, indexData.learningModel),
            relevantSceneId: this.findSceneForChapter(this.findChapterForEntity(sym.id, indexData.learningModel), indexData.sceneGraph)
          });
        }
      }
    }

    // 2. Search Files
    if (allowedCategories.has('FILE')) {
      const filePaths = Array.from(new Set(allSymbols.map(s => s.filePath)));
      for (const path of filePaths) {
        if (path.toLowerCase().includes(term)) {
          results.push({
            id: `search-file-${path}`,
            category: 'FILE',
            title: path,
            snippet: `File ${path}`,
            score: 0.75,
            entityId: path,
            filePath: path,
            relationships: [],
            evidence: [{ filePath: path, snippet: path }]
          });
        }
      }
    }

    // 3. Search APIs
    if (allowedCategories.has('API') && indexData.softwareModel.specializedDomainModel?.apiEndpoints) {
      for (const api of indexData.softwareModel.specializedDomainModel.apiEndpoints) {
        if (api.path.toLowerCase().includes(term) || (api.httpMethod && api.httpMethod.toLowerCase().includes(term))) {
          results.push({
            id: `search-api-${api.id}`,
            category: 'API',
            title: `${api.httpMethod || 'API'} ${api.path}`,
            snippet: `API endpoint handled by ${api.controllerSymbolId || 'controller'}`,
            score: 0.9,
            entityId: api.id,
            filePath: api.filePath,
            relationships: [{ type: 'HANDLED_BY', targetTitle: api.controllerSymbolId || 'controller' }],
            evidence: [{ filePath: api.filePath, snippet: `${api.httpMethod || ''} ${api.path}` }]
          });
        }
      }
    }

    // 4. Search Tables
    if (allowedCategories.has('TABLE') && indexData.softwareModel.specializedDomainModel?.databaseTables) {
      for (const tbl of indexData.softwareModel.specializedDomainModel.databaseTables) {
        if (tbl.tableName.toLowerCase().includes(term)) {
          results.push({
            id: `search-tbl-${tbl.tableName}`,
            category: 'TABLE',
            title: `Table: ${tbl.tableName}`,
            snippet: `Database table with columns: ${tbl.columns.map(c => c.name).join(', ')}`,
            score: 0.85,
            entityId: tbl.tableName,
            filePath: tbl.filePath,
            relationships: [],
            evidence: [{ filePath: tbl.filePath, snippet: `CREATE TABLE ${tbl.tableName}` }]
          });
        }
      }
    }

    // 5. Search Flows
    if (allowedCategories.has('FLOW') && indexData.behaviorModel) {
      for (const flow of indexData.behaviorModel.flows) {
        if (flow.name.toLowerCase().includes(term)) {
          results.push({
            id: `search-flow-${flow.id}`,
            category: 'FLOW',
            title: flow.name,
            snippet: flow.name,
            score: 0.88,
            entityId: flow.id,
            relationships: flow.steps.map(s => ({ type: 'STEPS_THROUGH', targetTitle: s.symbolId })).slice(0, 3),
            evidence: flow.steps.map(s => ({ filePath: s.symbolId, snippet: s.symbolId })).slice(0, 2)
          });
        }
      }
    }

    // 6. Search Concepts & Questions
    if (indexData.learningModel) {
      if (allowedCategories.has('CONCEPT')) {
        for (const ch of indexData.learningModel.chapters) {
          for (const concept of ch.concepts) {
            if (concept.title.toLowerCase().includes(term) || concept.explanation.toLowerCase().includes(term)) {
              results.push({
                id: `search-concept-${concept.id}`,
                category: 'CONCEPT',
                title: concept.title,
                snippet: concept.explanation,
                score: 0.85,
                entityId: concept.id,
                relationships: [],
                evidence: [],
                relevantChapterId: ch.id,
                relevantSceneId: this.findSceneForChapter(ch.id, indexData.sceneGraph)
              });
            }
          }
        }
      }

      if (allowedCategories.has('QUESTION')) {
        const questions = (indexData.learningModel as any).anticipatedQuestions || indexData.learningModel.chapters.flatMap(ch => (ch as any).anticipatedQuestions || []);
        for (const q of questions) {
          if (q.question.toLowerCase().includes(term) || (q.answer && q.answer.toLowerCase().includes(term)) || (q.answerSummary && q.answerSummary.toLowerCase().includes(term))) {
            results.push({
              id: `search-q-${q.id}`,
              category: 'QUESTION',
              title: q.question,
              snippet: q.answer || q.answerSummary || q.question,
              score: 0.95,
              entityId: q.id,
              relationships: [],
              evidence: [],
              relevantChapterId: q.chapterId || q.relatedChapterId,
              relevantSceneId: this.findSceneForChapter(q.chapterId || q.relatedChapterId, indexData.sceneGraph)
            });
          }
        }
      }
    }

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    const paginated = results.slice(query.offset || 0, (query.offset || 0) + limit);

    return {
      query: query.query,
      total: results.length,
      results: paginated
    };
  }

  private findChapterForEntity(entityId: string, learningModel?: LearningModel): string | undefined {
    if (!learningModel) return undefined;
    for (const ch of learningModel.chapters) {
      if (ch.concepts.some(c => c.targetEntityIds?.includes(entityId))) {
        return ch.id;
      }
    }
    return undefined;
  }

  private findSceneForChapter(chapterId?: string, sceneGraph?: CanonicalSceneGraph): string | undefined {
    if (!chapterId || !sceneGraph) return undefined;
    if (sceneGraph.chapterId === chapterId) {
      return sceneGraph.scenes[0]?.id;
    }
    return undefined;
  }
}
