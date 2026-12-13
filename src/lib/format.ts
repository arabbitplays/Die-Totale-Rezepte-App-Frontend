type DisplayableItem = {
  name: string;
  amount: number;
  unitString: string;
};

export function formatItem(item: DisplayableItem): string {
  if ((item.amount === 1 || item.amount === 0) && !item.unitString) {
    return item.name;
  }

  return [formatAmount(item.amount), item.unitString, item.name]
    .filter((part) => part !== '')
    .join(' ');
}

export function formatAmount(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '0';
  }

  return Number.isInteger(amount) ? String(amount) : String(amount);
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
