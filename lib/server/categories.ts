import type { Db, ObjectId } from "mongodb";
import type { TransactionType } from "@/lib/types";

export async function ensureCategory(
  db: Db,
  userId: string,
  name: string,
  type: TransactionType,
): Promise<ObjectId> {
  const trimmedName = name.trim() || "Other";
  const existing = await db.collection("categories").findOne({
    userId,
    name: trimmedName,
    type,
  });

  if (existing?._id) {
    return existing._id;
  }

  const now = new Date();
  const inserted = await db.collection("categories").insertOne({
    userId,
    name: trimmedName,
    type,
    color: type === "income" ? "#10b981" : "#8b5cf6",
    icon: type === "income" ? "📈" : "📉",
    createdAt: now,
    updatedAt: now,
  });

  return inserted.insertedId;
}

export async function ensureCategoriesBatch(
  db: Db,
  userId: string,
  items: Array<{ name: string; type: TransactionType }>,
): Promise<Map<string, ObjectId>> {
  const uniquePairs = new Map<string, { name: string; type: TransactionType }>();
  for (const item of items) {
    const cleanName = item.name.trim() || "Other";
    const key = `${item.type}:${cleanName}`;
    if (!uniquePairs.has(key)) {
      uniquePairs.set(key, { name: cleanName, type: item.type });
    }
  }

  const existingDocs = await db
    .collection("categories")
    .find({ userId })
    .toArray();

  const categoryMap = new Map<string, ObjectId>();
  for (const doc of existingDocs) {
    categoryMap.set(`${doc.type}:${doc.name}`, doc._id);
  }

  const now = new Date();
  const missingDocs: Array<{
    userId: string;
    name: string;
    type: TransactionType;
    color: string;
    icon: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  for (const [key, { name, type }] of uniquePairs) {
    if (!categoryMap.has(key)) {
      missingDocs.push({
        userId,
        name,
        type,
        color: type === "income" ? "#10b981" : "#8b5cf6",
        icon: type === "income" ? "📈" : "📉",
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  if (missingDocs.length > 0) {
    const result = await db.collection("categories").insertMany(missingDocs);
    missingDocs.forEach((doc, idx) => {
      const insertedId = result.insertedIds[idx];
      if (insertedId) {
        categoryMap.set(`${doc.type}:${doc.name}`, insertedId);
      }
    });
  }

  return categoryMap;
}
