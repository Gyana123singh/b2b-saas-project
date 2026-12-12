import fs from 'fs';
import net from 'net';

const PORT = Number(process.env.PORT || 3001);

function canBindPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '::');
  });
}

/**
 * Cleans `.next` before `next dev` starts, unless PORT is already in use.
 * Prevents stale `next build` artifacts from causing ENOENT manifest errors in dev mode.
 */
async function main() {
  const free = await canBindPort(PORT);
  if (!free) {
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
