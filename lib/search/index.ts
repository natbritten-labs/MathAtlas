import index from './generated-index.json';
import { isModuleEnabled } from '@/lib/feature-flags';
import { isModuleId } from '@/lib/modules';
import { ATLAS_EDGES } from '@/lib/atlas-graph';
import { searchDocuments, type SearchDocument } from './engine';

export function enabledDocuments(documents: SearchDocument[] = index): SearchDocument[] {
  return documents.filter(document => {
    if (!document.flag) return true;
    // Fail closed if the index names a module the registry no longer has.
    return isModuleId(document.flag) && isModuleEnabled(document.flag);
  });
}

export function searchAtlas(query: string) {
  return searchDocuments(enabledDocuments(), query, ATLAS_EDGES);
}
