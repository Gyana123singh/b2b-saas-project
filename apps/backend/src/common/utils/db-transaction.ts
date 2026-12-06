import mongoose, { ClientSession } from 'mongoose';

/**
 * Executes `fn` inside a MongoDB ACID transaction when connected to a replica set or mongos.
 * On standalone local MongoDB instances (error code 20 / IllegalOperation), falls back gracefully
 * to running `fn(null)` so local development and test suites remain functional without sacrificing
 * ACID atomicity in replica-set production environments.
 */
export async function runInDbTransaction<T>(
  fn: (session: ClientSession | null) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err: any) {
    const msg = String(err?.message || '');
    const isStandaloneUnsupported =
      err?.code === 20 ||
      err?.codeName === 'IllegalOperation' ||
      /replica set|Transaction numbers are only allowed/i.test(msg);

    if (isStandaloneUnsupported) {
      return await fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export function applySession<T extends { session?: (s: ClientSession | null) => T }>(
  query: T,
  session: ClientSession | null
): T {
  return session && typeof query.session === 'function' ? query.session(session) : query;
}
