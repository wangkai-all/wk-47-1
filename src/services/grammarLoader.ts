import { LanguageConfig } from '@/types/ast';

declare global {
  interface Window {
    TreeSitter?: any;
  }
}

class GrammarLoader {
  private cache: Map<string, any> = new Map();

  private loadingPromises: Map<string, Promise<any>> = new Map();

  private parser: any = null;

  async loadLanguage(langConfig: LanguageConfig): Promise<any> {
    if (this.cache.has(langConfig.id)) {
      return Promise.resolve(this.cache.get(langConfig.id)!);
    }

    if (this.loadingPromises.has(langConfig.id)) {
      return this.loadingPromises.get(langConfig.id)!;
    }

    const promise = this.doLoadLanguage(langConfig);
    this.loadingPromises.set(langConfig.id, promise);

    promise
      .then((lang) => {
        this.cache.set(langConfig.id, lang);
      })
      .finally(() => {
        this.loadingPromises.delete(langConfig.id);
      });

    return promise;
  }

  private async doLoadLanguage(langConfig: LanguageConfig): Promise<any> {
    try {
      const Parser = await import('web-tree-sitter');

      if (!this.parser) {
        await (Parser as any).init();
        this.parser = new (Parser as any)();
      }

      const response = await fetch(langConfig.wasmUrl);
      if (!response.ok) {
        throw new Error(`Failed to load WASM: ${response.statusText}`);
      }
      const wasmBuffer = await response.arrayBuffer();
      const wasmBytes = new Uint8Array(wasmBuffer);

      const language = await (Parser as any).Language.load(wasmBytes);
      return language;
    } catch (err) {
      console.warn('Failed to load Tree-sitter grammar:', err);
      throw err;
    }
  }

  isLoaded(langId: string): boolean {
    return this.cache.has(langId);
  }

  clearCache(): void {
    this.cache.clear();
    this.loadingPromises.clear();
  }

  getParser(): any {
    return this.parser;
  }
}

export const grammarLoader = new GrammarLoader();
