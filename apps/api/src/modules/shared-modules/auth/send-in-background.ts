/**
 * Detached work must never become an unhandled rejection: Node treats that as
 * a fatal error and would take down every in-flight request.
 * Logs the error message only — never an OTP, address, or payload.
 */
export function sendInBackground(
  label: string,
  work: Promise<unknown>,
): void {
  void work.catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'unknown error';
    // eslint-disable-next-line no-console
    console.error(`[${label}] ${message}`);
  });
}
