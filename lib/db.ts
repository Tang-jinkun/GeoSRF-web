
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'lib/mock-db.json');

export type User = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
};

export type Memory = {
  id: string;
  userId: string;
  type: 'knowledge' | 'rule' | 'experience';
  content: string;
  createdAt: string;
};

type DBData = {
  users: User[];
  memories: Memory[];
};

// Initialize with a default admin user
// email: admin@example.com
// password: password123
async function ensureDB() {
  if (!fs.existsSync(DB_PATH)) {
    const hashedPassword = await bcrypt.hash('password123', 10);
    const initialData: DBData = {
      users: [
        {
          id: 'admin-id',
          name: 'Admin User',
          email: 'admin@example.com',
          passwordHash: hashedPassword,
        },
      ],
      memories: [],
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
  }
}

function getDB(): DBData {
  // Synchronous read for simplicity in this mock
  if (!fs.existsSync(DB_PATH)) {
    // Should have been created by ensureDB, but if not (race condition), do basic init
    return { users: [], memories: [] };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function saveDB(data: DBData) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export async function getUser(email: string): Promise<User | null> {
  await ensureDB();
  const db = getDB();
  return db.users.find((u) => u.email === email) || null;
}

export async function updateUserPassword(email: string, newPassword: string) {
  await ensureDB();
  const db = getDB();
  const userIndex = db.users.findIndex((u) => u.email === email);
  if (userIndex === -1) return false;

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  db.users[userIndex].passwordHash = hashedPassword;
  saveDB(db);
  return true;
}

export async function getMemories(userId: string) {
  await ensureDB();
  const db = getDB();
  // Sort by createdAt desc
  return db.memories
    .filter((m) => m.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function addMemory(userId: string, type: Memory['type'], content: string) {
  await ensureDB();
  const db = getDB();
  const newMemory: Memory = {
    id: Math.random().toString(36).substring(2, 9),
    userId,
    type,
    content,
    createdAt: new Date().toISOString(),
  };
  db.memories.push(newMemory);
  saveDB(db);
  return newMemory;
}

export async function deleteMemory(id: string, userId: string) {
  await ensureDB();
  const db = getDB();
  const initialLength = db.memories.length;
  db.memories = db.memories.filter((m) => !(m.id === id && m.userId === userId));
  saveDB(db);
  return db.memories.length < initialLength;
}
