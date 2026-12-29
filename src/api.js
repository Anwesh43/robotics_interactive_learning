// Client for server/app.py. Every call rejects with an Error whose message can be shown to the user.
async function call(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the Python server. Start it with: python3 run.py");
  }
  const data = await res.json().catch(() => null);
  if (!data) throw new Error("Can't reach the Python server. Start it with: python3 run.py");
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

export const api = {
  health: () => call('GET', '/health'),
  /** -> {files: string[]} paths relative to algopractice/ */
  files: () => call('GET', '/files'),
  /** -> {content} ; error.status === 404 when missing */
  read: (path) => call('GET', `/file?path=${encodeURIComponent(path)}`),
  write: (path, content) => call('PUT', '/file', { path, content }),
  /** Run a saved .py file -> {ok, output, recording|null} */
  run: (path) => call('POST', '/run', { path }),
  /** Run a lesson's check.py against the saved file -> {ok, output} */
  check: (track, id) => call('POST', '/check', { track, id }),
  commit: (message) => call('POST', '/commit', { message }),
  push: () => call('POST', '/push', {}),
};
