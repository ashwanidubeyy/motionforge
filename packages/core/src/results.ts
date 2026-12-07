export type CoreError = {
  path: string;
  message: string;
};

export type CoreResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: CoreError[] };

export function coreOk<T>(data: T): CoreResult<T> {
  return { ok: true, data };
}

export function coreErr<T>(errors: CoreError[]): CoreResult<T> {
  return { ok: false, errors };
}

export function singleCoreError<T>(
  path: string,
  message: string,
): CoreResult<T> {
  return coreErr([{ path, message }]);
}