import type { InspectedPage } from '@rea/design';
import type { LayoutIssue } from '@rea/renderer-dom';
import type { AgentRef } from './sessions';

/** Canvas-side capabilities handed to the AI panel by the editor. */
export interface AgentCanvasContext {
  page: InspectedPage;
  selectedIds: readonly string[];
  refs: readonly AgentRef[];
  addRefs(refs: readonly AgentRef[]): void;
  removeRef(pageId: string, designId: string): void;
  clearRefs(): void;
  focus(designId: string): void;
  /** Briefly outline nodes the Agent just changed. */
  markTouched(ids: readonly string[]): void;
  /** Open the document-level design system picker and version diff dialog. */
  openSystemDialog?(): void;
  /** Measure real rendered DOM boxes on the active canvas for layout diagnostics. */
  auditLayout?(): Promise<LayoutIssue[]>;
}
