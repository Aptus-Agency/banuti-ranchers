import {
  boolean,
  char,
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core"

/**
 * Drizzle mirror of the SQLAlchemy schema (banuti-backend/app/models.py).
 * The Postgres database is created by the Python Alembic migration; this
 * schema maps onto it for reading/writing.
 *
 * NOTE on enums: SQLAlchemy stored enum NAMES ("OWNER", "COUNT_MISMATCH")
 * in the database, while the API contract uses lowercase values
 * ("owner", "count_mismatch"). Conversion: db = api.toUpperCase(),
 * api = db.toLowerCase().
 */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  role: varchar("role", { length: 12 }).notNull(), // OWNER | MANAGER | VET | WORKER
  username: varchar("username", { length: 60 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  // JS-side defaults: the Postgres tables were created by SQLAlchemy with
  // Python-side defaults, so the DB columns have no DEFAULT clauses.
  active: boolean("active").notNull().$defaultFn(() => true),
  createdAt: timestamp("created_at").defaultNow(),
})

export const herds = pgTable("herds", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 60 }).notNull().unique(),
  type: varchar("type", { length: 12 }).notNull(), // MAIN | TEMPORARY
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
})

export const animals = pgTable("animals", {
  id: serial("id").primaryKey(),
  tagNo: varchar("tag_no", { length: 40 }).notNull().unique(),
  breed: varchar("breed", { length: 60 }).notNull(),
  sex: char("sex", { length: 1 }).notNull(),
  dob: date("dob", { mode: "string" }),
  purpose: varchar("purpose", { length: 60 }).notNull().$defaultFn(() => "beef"),
  source: varchar("source", { length: 12 }).notNull().$defaultFn(() => "BRED"),
  acquiredAt: date("acquired_at", { mode: "string" }).notNull(),
  status: varchar("status", { length: 12 }).notNull().$defaultFn(() => "ACTIVE"),
  currentHerdId: integer("current_herd_id").references(() => herds.id),
  motherId: integer("mother_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
})

export const movements = pgTable("movements", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  animalId: integer("animal_id").notNull().references(() => animals.id),
  fromHerdId: integer("from_herd_id").references(() => herds.id),
  toHerdId: integer("to_herd_id").notNull().references(() => herds.id),
  movedAt: date("moved_at", { mode: "string" }).notNull(),
  reason: varchar("reason", { length: 255 }),
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
})

export const births = pgTable("births", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  motherId: integer("mother_id").references(() => animals.id),
  calfTag: varchar("calf_tag", { length: 40 }).notNull(),
  calfSex: char("calf_sex", { length: 1 }).notNull(),
  date: date("date", { mode: "string" }).notNull(),
  herdId: integer("herd_id").references(() => herds.id),
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
})

export const healthCases = pgTable("health_cases", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  animalId: integer("animal_id").notNull().references(() => animals.id),
  diagnosis: varchar("diagnosis", { length: 255 }),
  vetId: integer("vet_id").references(() => users.id),
  sickbayInAt: date("sickbay_in_at", { mode: "string" }).notNull(),
  sickbayOutAt: date("sickbay_out_at", { mode: "string" }),
  clearanceDueAt: date("clearance_due_at", { mode: "string" }).notNull(),
  outcome: varchar("outcome", { length: 12 }), // RECOVERED | SOLD | DIED
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
})

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  animalId: integer("animal_id").notNull().references(() => animals.id),
  buyer: varchar("buyer", { length: 120 }).notNull(),
  priceUgx: integer("price_ugx").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  voided: boolean("voided").notNull().$defaultFn(() => false),
  createdAt: timestamp("created_at").defaultNow(),
})

export const purchases = pgTable("purchases", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  animalId: integer("animal_id").notNull().references(() => animals.id),
  seller: varchar("seller", { length: 120 }).notNull(),
  priceUgx: integer("price_ugx").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
})

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  category: varchar("category", { length: 12 }).notNull(), // FEED | VET_MEDS | LABOR | TRANSPORT | OTHER
  amountUgx: integer("amount_ugx").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  description: varchar("description", { length: 255 }),
  herdId: integer("herd_id").references(() => herds.id),
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  voided: boolean("voided").notNull().$defaultFn(() => false),
  createdAt: timestamp("created_at").defaultNow(),
})

export const dailyCounts = pgTable(
  "daily_counts",
  {
    id: serial("id").primaryKey(),
    herdId: integer("herd_id").notNull().references(() => herds.id),
    date: date("date", { mode: "string" }).notNull(),
    count: integer("count").notNull(),
    recordedBy: integer("recorded_by").notNull().references(() => users.id),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => [unique("uq_daily_count_herd_date").on(t.herdId, t.date)]
)

export const deaths = pgTable("deaths", {
  id: serial("id").primaryKey(),
  clientUuid: varchar("client_uuid", { length: 64 }).notNull().unique(),
  animalId: integer("animal_id").notNull().references(() => animals.id),
  date: date("date", { mode: "string" }).notNull(),
  cause: varchar("cause", { length: 255 }),
  recordedBy: integer("recorded_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
})

export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  type: varchar("type", { length: 20 }).notNull(),
  severity: varchar("severity", { length: 10 }).notNull().$defaultFn(() => "HIGH"),
  animalId: integer("animal_id").references(() => animals.id),
  herdId: integer("herd_id").references(() => herds.id),
  message: varchar("message", { length: 255 }).notNull(),
  raisedAt: date("raised_at", { mode: "string" }).notNull(),
  status: varchar("status", { length: 10 }).notNull().$defaultFn(() => "OPEN"), // OPEN | RESOLVED
  resolvedBy: integer("resolved_by").references(() => users.id),
  resolvedAt: date("resolved_at", { mode: "string" }),
  createdAt: timestamp("created_at").defaultNow(),
})

export type UserRow = typeof users.$inferSelect
export type HerdRow = typeof herds.$inferSelect
export type AnimalRow = typeof animals.$inferSelect
export type AlertRow = typeof alerts.$inferSelect
