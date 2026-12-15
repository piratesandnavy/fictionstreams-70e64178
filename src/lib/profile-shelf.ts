export function readingProgress(canonBranchIds: string[], lastBranch: string | null) {
  const bookmarkIndex = lastBranch ? canonBranchIds.indexOf(lastBranch) : -1;
  return {
    canonDrops: canonBranchIds.length,
    readDrops: bookmarkIndex >= 0 ? bookmarkIndex + 1 : 0,
  };
}
