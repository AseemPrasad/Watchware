import { LearningModel, Chapter, Scene } from '@watchware/contracts';
import { WatchwareDatabaseClient } from '../db-client.js';

export class LearningRepository {
  constructor(private db: WatchwareDatabaseClient) {}

  public async insertLearningModel(model: LearningModel): Promise<LearningModel> {
    this.db.getTable('learning_models').set(model.id, model);
    for (const chapter of model.chapters) {
      this.db.getTable('chapters').set(chapter.id, chapter);
    }
    return model;
  }

  public async insertScene(scene: Scene): Promise<Scene> {
    this.db.getTable('scenes').set(scene.id, scene);
    return scene;
  }

  public async getLearningModelBySnapshot(snapshotId: string): Promise<LearningModel | null> {
    const models = this.db.getTable('learning_models');
    for (const model of models.values()) {
      if (model.snapshotId === snapshotId) {
        return model;
      }
    }
    return null;
  }

  public async getScenesByChapter(chapterId: string): Promise<Scene[]> {
    const scenes = this.db.getTable('scenes');
    const results: Scene[] = [];
    for (const scene of scenes.values()) {
      if (scene.chapterId === chapterId) {
        results.push(scene);
      }
    }
    return results;
  }
}
