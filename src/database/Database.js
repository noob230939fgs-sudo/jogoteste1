import { openDB } from 'idb';
import { getDefaultQuestions } from './DefaultQuestions';

const DB_NAME = 'NocturnaDB';
const DB_VERSION = 2;
const STORE_NAME = 'questions';

let dbInstance = null;

export async function initializeDatabase() {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_source', 'source');
        store.createIndex('by_active', 'active');
      }

      // Se a versão antiga for menor que a nova, forçar atualização das perguntas padrão
      if (oldVersion > 0 && oldVersion < DB_VERSION) {
        // Marcamos que precisamos sincronizar perguntas padrão
        // No upgrade não podemos fazer transações em outros stores de forma fácil
        // mas podemos usar o store recém aberto
      }
    },
    async blocked() {
      console.warn('Database blocked');
    },
    blocking() {
      console.warn('Database blocking');
    }
  });

  await seedDefaultQuestions();
  return dbInstance;
}

async function seedDefaultQuestions() {
  const defaults = getDefaultQuestions();
  const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);

  for (const q of defaults) {
    const existing = await store.get(q.id);
    if (!existing) {
      await store.add(q);
    } else if (existing.source === 'default' && !existing.modified) {
      // Se for uma pergunta padrão não modificada, atualizamos para garantir o texto novo
      // ou apenas garantir que ela exista com os dados corretos
      await store.put(q);
    }
  }
  await tx.done;
}

export async function getAllQuestions() {
  const db = await initializeDatabase();
  return db.getAll(STORE_NAME);
}

export async function getActiveQuestions() {
  const db = await initializeDatabase();
  const all = await db.getAll(STORE_NAME);
  return all.filter(q => q.active);
}

export async function getQuestionById(id) {
  const db = await initializeDatabase();
  return db.get(STORE_NAME, id);
}

export async function addQuestion(question) {
  const db = await initializeDatabase();
  return db.add(STORE_NAME, question);
}

export async function updateQuestion(id, data) {
  const db = await initializeDatabase();
  const existing = await db.get(STORE_NAME, id);
  if (!existing) throw new Error('Pergunta não encontrada');
  const updated = { ...existing, ...data };
  return db.put(STORE_NAME, updated);
}

export async function deleteQuestion(id) {
  const db = await initializeDatabase();
  return db.delete(STORE_NAME, id);
}

export async function restoreDefaultQuestions() {
  const db = await initializeDatabase();
  const defaults = getDefaultQuestions();

  const tx = db.transaction(STORE_NAME, 'readwrite');

  await tx.store.clear();

  for (const q of defaults) {
    await tx.store.add(q);
  }

  await tx.done;
  return getAllQuestions();
}

export async function getQuestionsBySource(source) {
  const db = await initializeDatabase();
  const all = await db.getAll(STORE_NAME);
  return all.filter(q => q.source === source);
}

export async function setQuestionActive(id, active) {
  return updateQuestion(id, { active });
}
