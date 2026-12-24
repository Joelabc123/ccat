import { chmod, link, mkdtemp, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { backup, DatabaseSync } from "node:sqlite";

async function saveSnapshot(source, target) {
  const db = new DatabaseSync(source, { readOnly: true });
  let temporary;
  try {
    temporary = await mkdtemp(join(dirname(target), ".ccat-backup-"));
    const snapshot = join(temporary, "snapshot.sqlite");
    db.exec("PRAGMA busy_timeout = 5000");
    await backup(db, snapshot);

    const copy = new DatabaseSync(snapshot);
    let rows;
    try {
      copy.exec("PRAGMA journal_mode = DELETE");
      const result = copy.prepare("PRAGMA integrity_check").all();
      if (result.length !== 1 || result[0].integrity_check !== "ok") throw new Error("SQLite-Integritätsprüfung fehlgeschlagen.");
      rows = copy.prepare("SELECT count(*) AS count FROM attempts").get().count;
    } finally {
      copy.close();
    }
    await chmod(snapshot, 0o600);
    await link(snapshot, target);
    console.log(`Geprüfte Kopie gespeichert. Versuche: ${rows}.`);
  } finally {
    db.close();
    if (temporary) await rm(temporary, { recursive: true, force: true });
  }
}

const [target, source = process.env.CCAT_DB_PATH || ".data/ccat.sqlite"] = process.argv.slice(2);
if (!target) {
  console.error("Aufruf: node scripts/backup-database.mjs ZIEL [QUELLE]");
  process.exitCode = 1;
} else {
  try {
    await saveSnapshot(resolve(source), resolve(target));
  } catch (error) {
    console.error(error instanceof Error && error.code === "EEXIST" ? "Die Zieldatei existiert bereits." : error.message);
    process.exitCode = 1;
  }
}
