import fs from 'fs';
import net from 'net';

const PORT = Number(process.env.PORT || 3000);

function isPortOpen(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const done = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(300);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

/**
 * Cleans `.next` before `next dev` starts, unless port 3000 already has a running server.
 * Prevents a duplicate `pnpm dev:frontend` invocation from deleting `.next` under a live server.
 */
async function main() {
  const inUse = (await isPortOpen('127.0.0.1', PORT)) || (await isPortOpen('::1', PORT));
  if (inUse) {
    console.error(
      `[predev] Port ${PORT} is already in use. Skipping .next cleanup so the running Next.js server is not corrupted.`
    );
    process.exit(1);
  }

  try {
    fs.rmSync('.next', { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors when .next is absent
  }
}

main();
