import { CancelToken } from '@/types/ast';

export function createCancelToken(): CancelToken {
  let canceled = false;
  const callbacks: (() => void)[] = [];

  return {
    get isCanceled() {
      return canceled;
    },
    cancel() {
      if (!canceled) {
        canceled = true;
        callbacks.forEach((cb) => {
          try {
            cb();
          } catch {
            // ignore
          }
        });
      }
    },
    onCancel(callback: () => void) {
      if (canceled) {
        callback();
      } else {
        callbacks.push(callback);
      }
    },
  };
}

export async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}
