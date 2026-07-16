import type { HttpError } from "./http-error.js";

export interface HttpErrorListener<TData = unknown, TBody = unknown> {
  readonly status?: number | number[];
  onError(error: HttpError<TData, TBody>): void | Promise<void>;
}

export async function notifyHttpErrorListeners(
  error: HttpError,
  listeners: readonly HttpErrorListener[],
): Promise<void> {
  for (const listener of listeners) {
    if (!matchesStatus(error.status, listener.status)) {
      continue;
    }

    try {
      await listener.onError(error);
    } catch (listenerError) {
      // A failing listener must not mask the original HttpError.
      console.error("[tigernate] HttpErrorListener threw while handling an HttpError:", listenerError);
    }
  }
}

function matchesStatus(
  errorStatus: number | undefined,
  listenerStatus: number | number[] | undefined,
): boolean {
  if (listenerStatus === undefined) {
    return true;
  }

  if (errorStatus === undefined) {
    return false;
  }

  return Array.isArray(listenerStatus)
    ? listenerStatus.includes(errorStatus)
    : listenerStatus === errorStatus;
}
