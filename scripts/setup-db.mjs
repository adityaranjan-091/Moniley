import { MongoClient } from "mongodb";

async function setupIndexes() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is required to set up database indexes.");
  }

  const client = new MongoClient(uri);
  await client.connect();

  try {
    const db = client.db();
    const collections = await db.listCollections().toArray();
    const collectionNames = new Set(collections.map((c) => c.name));

    const requiredCollections = [
      "users",
      "transactions",
      "categories",
      "budgets",
      "goals",
      "chat_conversations",
    ];

    for (const name of requiredCollections) {
      if (!collectionNames.has(name)) {
        await db.createCollection(name);
      }
    }

    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("transactions").createIndex({ userId: 1, date: -1 }),
      db.collection("transactions").createIndex({ userId: 1, type: 1 }),
      db.collection("transactions").createIndex({ categoryId: 1 }),
      db.collection("categories").createIndex({ userId: 1, type: 1 }),
      db
        .collection("budgets")
        .createIndex({ userId: 1, category: 1 }, { unique: true }),
      db.collection("goals").createIndex({ userId: 1 }),
      db
        .collection("chat_conversations")
        .createIndex({ userId: 1, updatedAt: -1 }),
    ]);

    console.log("MongoDB collections and indexes verified.");
  } finally {
    await client.close();
  }
}

setupIndexes().catch((err) => {
  console.error("Failed to setup MongoDB indexes:", err);
  process.exit(1);
});
