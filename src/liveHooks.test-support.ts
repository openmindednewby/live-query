export interface Item {
  id: string;
  state: string;
}

export const TOPIC = 'work.digest';

export const item = (id: string, state: string): Item => ({ id, state });

export const digest = (...items: Item[]): { items: Item[] } => ({ items });

export const keyOf = (value: Item): string => value.id;

export const toState = (value: Item): string => value.state;
