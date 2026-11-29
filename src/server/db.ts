import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import * as schema from "./schema"

const connectionString =
  process.env.DATABASE_URL || "postgresql://localhost:5432/banuti"

const pool = new Pool({
  connectionString,
  max: 10,
  ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
    ? undefined
    : { rejectUnauthorized: false },
})

export const db = drizzle(pool, { schema })
