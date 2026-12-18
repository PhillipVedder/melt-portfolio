import {
  siAmazon,
  siApple,
  siChase,
  siGoogle,
  siMeta,
  siMicrosoft,
  siNvidia,
  siTesla,
  siVisa,
} from 'simple-icons';

export const marks: Record<string, string> = {
  AAPL: siApple.path,
  NVDA: siNvidia.path,
  MSFT: siMicrosoft.path,
  AMZN: siAmazon.path,
  TSLA: siTesla.path,
  GOOGL: siGoogle.path,
  META: siMeta.path,
  JPM: siChase.path,
  V: siVisa.path,
};
export const initials: Record<string, string> = { CASH: '$', JNJ: 'J&J', XOM: 'Ex', COST: 'Co' };
