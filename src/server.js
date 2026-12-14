const { MongoClient } = require('mongodb');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017/notesdb';

let notes = null; // the MongoDB collection, once connected

// Keep trying to connect, so the app survives MongoDB starting a bit later than it.
async function connectWithRetry() {
  const client = new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 3000 });
  for (;;) {
    try {
      await client.connect();
      notes = client.db().collection('notes');
      console.log(`Connected to MongoDB at ${MONGO_URL}`);
      return;
    } catch (err) {
      console.log(`MongoDB not reachable (${err.message}), retrying in 3s...`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

const server = createApp(() => notes).listen(PORT, () => {
  console.log(`Notes app listening on port ${PORT}`);
});
connectWithRetry();

process.on('SIGTERM', () => server.close(() => process.exit(0)));
