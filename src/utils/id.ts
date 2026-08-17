let idCounter = 1;

export function newId(): string {
  return 'n' + (idCounter++);
}

export function resetIdCounter(counter: number): void {
  idCounter = Math.max(1, counter);
}

export function getIdCounter(): number {
  return idCounter;
}