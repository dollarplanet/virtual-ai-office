import 'server-only'

import { MongoClient, type Db } from 'mongodb'

const DEFAULT_DATABASE = 'virtual_ai_office'

type MongoGlobal = {
  officeMongoClient?: MongoClient
  officeMongoPromise?: Promise<MongoClient>
}

const globalForMongo = globalThis as unknown as MongoGlobal

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) {
    throw new Error(
      'MONGODB_URI belum diatur. Tambahkan connection string MongoDB ke environment.',
    )
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    throw new Error('MONGODB_URI harus diawali mongodb:// atau mongodb+srv://.')
  }
  return uri
}

function getMongoDatabaseName(): string {
  return process.env.MONGODB_DB?.trim() || DEFAULT_DATABASE
}

export function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo.officeMongoPromise) {
    const client = new MongoClient(getMongoUri(), {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    })
    globalForMongo.officeMongoClient = client
    globalForMongo.officeMongoPromise = client.connect().catch((error) => {
      globalForMongo.officeMongoPromise = undefined
      globalForMongo.officeMongoClient = undefined
      throw error
    })
  }
  return globalForMongo.officeMongoPromise
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient()
  return client.db(getMongoDatabaseName())
}

export { getMongoDatabaseName }
