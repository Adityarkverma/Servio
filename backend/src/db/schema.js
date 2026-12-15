import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const subscriptionTierEnum = pgEnum("subscription_tier", [
  "free",
  "pro",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash"), // nullable for Google OAuth users
  googleId: varchar("google_id", { length: 255 }).unique(), // nullable for email users
  authProvider: varchar("auth_provider", { length: 50 }).default("email").notNull(),
  firstName: varchar("first_name", { length: 255 }).notNull(),
  lastName: varchar("last_name", { length: 255 }),
  imageUrl: text("image_url"),
  subscriptionTier: subscriptionTierEnum("subscription_tier")
    .default("free")
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


export const cuisineEnum = pgEnum("cuisine", [
  "italian",
  "chinese",
  "mexican",
  "indian",
  "american",
  "thai",
  "japanese",
  "mediterranean",
  "french",
  "korean",
  "vietnamese",
  "spanish",
  "greek",
  "turkish",
  "moroccan",
  "brazilian",
  "caribbean",
  "middle eastern",
  "british",
  "german",
  "portuguese",
  "other"
]);

export const categoryEnum = pgEnum("category", [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "dessert"
]);

export const recipes = pgTable("recipes", {
  id: uuid("id").defaultRandom().primaryKey(),
  author: uuid("author")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  cuisine: cuisineEnum("cuisine"),
  category: categoryEnum("category"),
  ingredients: jsonb("ingredients"),
  instructions: jsonb("instructions"),
  imageUrl: text("image_url"),
  isPublic: boolean("is_public").default(false).notNull(),
  prepTime: integer("prep_time"),
  cookTime: integer("cook_time"),
  servings: integer("servings"),
  nutrition: jsonb("nutrition"),
  tips: jsonb("tips"),
  substitutions: jsonb("substitutions"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const pantryItems = pgTable("pantry_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  quantity: varchar("quantity", { length: 100 }),
  imageUrl: text("image_url"),
  owner: uuid("owner")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const savedRecipes = pgTable("saved_recipes", {
  id: uuid("id").defaultRandom().primaryKey(),
  user: uuid("user")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  recipe: uuid("recipe")
    .references(() => recipes.id, { onDelete: "cascade" })
    .notNull(),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  recipes: many(recipes),
  pantryItems: many(pantryItems),
  savedRecipes: many(savedRecipes),
}));

export const recipesRelations = relations(recipes, ({ one, many }) => ({
  author: one(users, {
    fields: [recipes.author],
    references: [users.id],
  }),
  savedRecipes: many(savedRecipes),
}));

export const pantryItemsRelations = relations(pantryItems, ({ one }) => ({
  owner: one(users, {
    fields: [pantryItems.owner],
    references: [users.id],
  }),
}));

export const savedRecipesRelations = relations(savedRecipes, ({ one }) => ({
  user: one(users, {
    fields: [savedRecipes.user],
    references: [users.id],
  }),
  recipe: one(recipes, {
    fields: [savedRecipes.recipe],
    references: [recipes.id],
  }),
}));