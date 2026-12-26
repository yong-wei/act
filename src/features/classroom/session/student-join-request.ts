import {
  classifyBrowserCompatibilityFailure,
  createTimeoutSignal,
  isBrowserCompatibilityError,
  type TimeoutSignalHandle,
} from '@/lib/browser-compatibility';

export async function lookupStudentClassroom(joinCode: string): Promise<Response> {
  const url = `/api/session/join?code=${encodeURIComponent(joinCode)}`;
  for (let attempt = 0; ; attempt += 1) {
    let retryAfterSeconds = 0;
    let timeoutSignal: TimeoutSignalHandle | null = null;
    try {
      timeoutSignal = createTimeoutSignal(7000);
      const response = await fetch(url, { cache: 'no-store', signal: timeoutSignal.signal });
      if (attempt === 2 || (response.status !== 429 && response.status < 500)) return response;
      retryAfterSeconds = Number(response.headers.get('Retry-After')) || 0;
    } catch (error) {
      if (isBrowserCompatibilityError(error)) throw error;
      const issue = classifyBrowserCompatibilityFailure(error, 'classroom');
      if (issue) throw new Error(issue.message);
      if (attempt === 2) throw error;
    } finally {
      timeoutSignal?.cleanup();
    }
    const delay = Math.max(400 * (attempt + 1), Math.min(5000, retryAfterSeconds * 1000));
    await new Promise(resolve => setTimeout(resolve, delay + Math.random() * 550));
  }
}
