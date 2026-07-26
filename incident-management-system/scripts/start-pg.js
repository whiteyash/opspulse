const EmbeddedPostgres = require('embedded-postgres').default;
const path = require('path');

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir: path.join(__dirname, '../.pgdata_embedded'),
    port: 5432,
    user: 'opspulse',
    password: 'opspulse_secret',
    database: 'opspulse',
    persistent: true,
  });

  try {
    await pg.initialise();
  } catch (err) {
    // Already initialised
  }

  await pg.start();

  try {
    await pg.createDatabase('opspulse');
  } catch (err) {
    // Database may already exist
  }

  console.log('🚀 Native PostgreSQL server started and listening on postgresql://opspulse:opspulse_secret@127.0.0.1:5432/opspulse');

  process.on('SIGINT', async () => {
    await pg.stop();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await pg.stop();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('Failed to start EmbeddedPostgres:', err);
  process.exit(1);
});
