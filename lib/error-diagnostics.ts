export interface ErrorDiagnostics {
  message: string;
  details?: unknown;
  hint?: string;
  code?: string;
  name?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getOptionalString(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  return undefined;
}

export function getErrorDiagnostics(error: unknown): ErrorDiagnostics {
  const record = isRecord(error) ? error : {};
  const message =
    (error instanceof Error ? error.message : undefined) ??
    getOptionalString(record.message) ??
    getOptionalString(record.error) ??
    "Unknown error";

  return {
    message,
    details: record.details,
    hint: getOptionalString(record.hint),
    code: getOptionalString(record.code),
    name: error instanceof Error ? error.name : getOptionalString(record.name),
  };
}

export function isSupabaseMissingColumnError(error: unknown, column: string) {
  const diagnostics = getErrorDiagnostics(error);
  const haystack = `${diagnostics.message} ${String(diagnostics.details ?? "")} ${diagnostics.hint ?? ""}`.toLowerCase();

  return (
    diagnostics.code === "42703" ||
    diagnostics.code === "PGRST204" ||
    (haystack.includes(column.toLowerCase()) && haystack.includes("column"))
  );
}
