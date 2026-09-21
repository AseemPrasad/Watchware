import { LearningChapter } from '@watchware/contracts';

export class TopologicalLearningSorter {
  public sortChapters(chapters: LearningChapter[]): {
    sortedChapters: LearningChapter[];
    hasCycles: boolean;
  } {
    const chapterMap = new Map<string, LearningChapter>();
    const inDegree = new Map<string, number>();
    const adjList = new Map<string, string[]>();

    for (const ch of chapters) {
      chapterMap.set(ch.id, ch);
      inDegree.set(ch.id, 0);
      adjList.set(ch.id, []);
    }

    // Build dependency graph edges from prerequisiteChapterIds
    for (const ch of chapters) {
      for (const preId of ch.prerequisiteChapterIds) {
        if (chapterMap.has(preId)) {
          adjList.get(preId)!.push(ch.id);
          inDegree.set(ch.id, (inDegree.get(ch.id) || 0) + 1);
        }
      }
    }

    // Kahn's algorithm for topological sorting
    const queue: string[] = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) {
        queue.push(id);
      }
    }

    const sortedIds: string[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      sortedIds.push(current);

      for (const neighbor of adjList.get(current) || []) {
        inDegree.set(neighbor, inDegree.get(neighbor)! - 1);
        if (inDegree.get(neighbor) === 0) {
          queue.push(neighbor);
        }
      }
    }

    const hasCycles = sortedIds.length !== chapters.length;

    if (hasCycles) {
      // Return original chapters ordered by order property as fallback
      return {
        sortedChapters: [...chapters].sort((a, b) => a.order - b.order),
        hasCycles: true
      };
    }

    const sortedChapters = sortedIds.map((id, index) => ({
      ...chapterMap.get(id)!,
      order: index + 1
    }));

    return {
      sortedChapters,
      hasCycles: false
    };
  }
}
