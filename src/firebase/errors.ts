export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  code: string;
  operationType: OperationType;
  path: string | null;
}

function extractSafeErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code.length > 0) return code;
  }
  return 'firestore_error';
}

/**
 * Reports Firestore errors without logging or throwing user PII
 * (no email addresses, provider emails, UIDs, or raw internal tokens).
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    code: extractSafeErrorCode(error),
    operationType,
    path,
  };
  console.error('Firestore operation failed:', errInfo.code, errInfo.operationType, errInfo.path);
  throw new Error(
    `Cloud sync ${errInfo.operationType} failed (${errInfo.code}). Please try again or continue locally.`
  );
}
