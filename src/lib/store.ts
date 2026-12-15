import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/** Folder for the site's own data files (accounts, listings, offers…). Not in git. */
export const DATA_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.DATA_DIR || ".data",
);

/**
 * A list kept in one JSON file. Changes run one at a time so two requests cannot overwrite each
 * other. Good for one server; move to a database before running more than one.
 */
export function jsonList<T>(name: string, max = 5000) {
  const file = path.join(DATA_DIR, `${name}.json`);
  let queue = Promise.resolve();
  const read = () =>
    readFile(file, "utf8").then(
      (s) => JSON.parse(s) as T[],
      () => [] as T[],
    );
  function change<R>(fn: (list: T[]) => R | Promise<R>) {
    const run = queue.then(async () => {
      const list = await read();
      const out = await fn(list);
      if (list.length > max) list.length = max;
      await mkdir(DATA_DIR, { recursive: true });
      await writeFile(file, JSON.stringify(list, null, 2));
      return out;
    });
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }
  return { read, change };
}
