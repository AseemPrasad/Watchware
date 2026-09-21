import { LanguageCapability } from '@watchware/contracts';

export class LanguageCapabilityRegistry {
  private capabilities: Map<string, LanguageCapability> = new Map();
  private extensionMap: Map<string, string> = new Map();

  constructor() {
    this.registerBuiltinLanguages();
  }

  private registerBuiltinLanguages(): void {
    const defaultLanguages: LanguageCapability[] = [
      {
        languageId: 'typescript',
        displayName: 'TypeScript',
        extensions: ['.ts', '.tsx'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: false
      },
      {
        languageId: 'javascript',
        displayName: 'JavaScript',
        extensions: ['.js', '.jsx', '.mjs', '.cjs'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: false,
        isPlugin: false
      },
      {
        languageId: 'python',
        displayName: 'Python',
        extensions: ['.py', '.pyw'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: false
      },
      {
        languageId: 'java',
        displayName: 'Java',
        extensions: ['.java'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: false
      },
      {
        languageId: 'go',
        displayName: 'Go',
        extensions: ['.go'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: false
      },
      // Plugin interfaces for extension
      {
        languageId: 'rust',
        displayName: 'Rust',
        extensions: ['.rs'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: true
      },
      {
        languageId: 'csharp',
        displayName: 'C#',
        extensions: ['.cs'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: true
      },
      {
        languageId: 'cpp',
        displayName: 'C/C++',
        extensions: ['.c', '.cpp', '.cc', '.cxx', '.h', '.hpp'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: true
      },
      {
        languageId: 'php',
        displayName: 'PHP',
        extensions: ['.php', '.phtml'],
        supportsDeclarations: true,
        supportsReferences: true,
        supportsImportsExports: true,
        supportsCalls: true,
        supportsTypeRelationships: true,
        isPlugin: true
      }
    ];

    for (const lang of defaultLanguages) {
      this.registerLanguage(lang);
    }
  }

  public registerLanguage(capability: LanguageCapability): void {
    this.capabilities.set(capability.languageId, capability);
    for (const ext of capability.extensions) {
      this.extensionMap.set(ext.toLowerCase(), capability.languageId);
    }
  }

  public detectLanguage(filePath: string): LanguageCapability | undefined {
    const ext = this.extractExtension(filePath);
    if (!ext) return undefined;
    const languageId = this.extensionMap.get(ext.toLowerCase());
    return languageId ? this.capabilities.get(languageId) : undefined;
  }

  public getCapability(languageId: string): LanguageCapability | undefined {
    return this.capabilities.get(languageId);
  }

  public getAllCapabilities(): LanguageCapability[] {
    return Array.from(this.capabilities.values());
  }

  private extractExtension(filePath: string): string | undefined {
    const idx = filePath.lastIndexOf('.');
    return idx !== -1 ? filePath.substring(idx) : undefined;
  }
}
