let showroomUnlockedInVisit = false;

export function isShowroomUnlocked(): boolean {
  return showroomUnlockedInVisit;
}

export function setShowroomUnlocked(unlocked: boolean): void {
  showroomUnlockedInVisit = unlocked;
}
