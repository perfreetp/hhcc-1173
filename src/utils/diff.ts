import { diff_match_patch, Diff } from 'diff-match-patch';

const dmp = new diff_match_patch();

export interface DiffResult {
  html: string;
  changes: {
    type: 'insert' | 'delete' | 'equal';
    text: string;
  }[];
  similarity: number;
}

export function computeTextDiff(oldText: string, newText: string): DiffResult {
  const diffs = dmp.diff_main(oldText, newText);
  dmp.diff_cleanupSemantic(diffs);
  
  const changes: DiffResult['changes'] = diffs.map(([op, text]) => ({
    type: op === 1 ? 'insert' : op === -1 ? 'delete' : 'equal',
    text,
  }));

  let html = '';
  let insertions = 0;
  let deletions = 0;
  let equal = 0;

  for (const [op, text] of diffs) {
    if (op === 1) {
      html += `<span class="bg-success/20 text-success border-b-2 border-b-success">${escapeHtml(text)}</span>`;
      insertions += text.length;
    } else if (op === -1) {
      html += `<span class="bg-danger/20 text-danger line-through border-b-2 border-b-danger">${escapeHtml(text)}</span>`;
      deletions += text.length;
    } else {
      html += escapeHtml(text);
      equal += text.length;
    }
  }

  const total = insertions + deletions + equal;
  const similarity = total > 0 ? Math.round((equal / total) * 100) : 100;

  return { html, changes, similarity };
}

export function computeLineDiff(oldText: string, newText: string): DiffResult {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  
  const diffs = dmp.diff_main(oldLines.join('\x00'), newLines.join('\x00'));
  dmp.diff_cleanupSemantic(diffs);

  const changes: DiffResult['changes'] = [];
  let html = '';
  let insertions = 0;
  let deletions = 0;
  let equal = 0;

  for (const [op, text] of diffs) {
    const lines = text.split('\x00').filter(l => l.length > 0);
    for (const line of lines) {
      if (op === 1) {
        changes.push({ type: 'insert', text: line });
        html += `<div class="animate-diff-add px-2 py-1">+ ${escapeHtml(line)}</div>`;
        insertions += line.length;
      } else if (op === -1) {
        changes.push({ type: 'delete', text: line });
        html += `<div class="animate-diff-remove px-2 py-1">- ${escapeHtml(line)}</div>`;
        deletions += line.length;
      } else {
        changes.push({ type: 'equal', text: line });
        html += `<div class="px-2 py-1 text-text-secondary">  ${escapeHtml(line)}</div>`;
        equal += line.length;
      }
    }
  }

  const total = insertions + deletions + equal;
  const similarity = total > 0 ? Math.round((equal / total) * 100) : 100;

  return { html, changes, similarity };
}

export function hasSignificantChange(oldText: string, newText: string, threshold: number = 5): boolean {
  const { similarity } = computeTextDiff(oldText, newText);
  return similarity < (100 - threshold);
}

export function getChangeType(oldText: string, newText: string): 'none' | 'minor' | 'major' {
  const { similarity } = computeTextDiff(oldText, newText);
  if (similarity >= 98) return 'none';
  if (similarity >= 90) return 'minor';
  return 'major';
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function formatDiffStats(oldText: string, newText: string): {
  added: number;
  removed: number;
  unchanged: number;
  similarity: number;
} {
  const { changes, similarity } = computeTextDiff(oldText, newText);
  
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  for (const change of changes) {
    if (change.type === 'insert') added += change.text.length;
    else if (change.type === 'delete') removed += change.text.length;
    else unchanged += change.text.length;
  }

  return { added, removed, unchanged, similarity };
}
