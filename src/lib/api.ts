export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T = Record<string, never>>(
  action: string,
  body: unknown = {},
): Promise<T> {
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const value = await response.json();
  if (!response.ok) throw new ApiError(value.error, response.status);
  return value;
}
export function explain(e: unknown) {
  return e instanceof ApiError
    ? e.message
    : "Connection interrupted. Please try again.";
}
