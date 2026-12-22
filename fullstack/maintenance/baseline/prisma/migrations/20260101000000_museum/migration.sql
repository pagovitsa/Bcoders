CREATE TABLE "Stop" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL CHECK ("minutes" > 0)
);
