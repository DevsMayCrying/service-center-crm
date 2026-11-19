import { app } from '../src/app';

const server = app.listen(0, async () => {
  const address = server.address();
  if (!address || typeof address === 'string') {
    console.error('Could not start smoke-test server');
    process.exitCode = 1;
    server.close();
    return;
  }
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/healthz`);
    const payload = await response.json() as { status?: string };
    if (!response.ok || payload.status !== 'ok') throw new Error(`Unexpected health response: ${response.status}`);
    console.log('Smoke check passed: API health endpoint is responding.');
  } catch (error) {
    console.error('Smoke check failed:', error);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
