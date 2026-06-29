// Prisma 7 config — manages database connection for CLI commands
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Use Session mode pooler (port 5432) for db push/migrate — supports DDL
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});
