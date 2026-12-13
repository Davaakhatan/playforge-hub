import { PrismaClient } from '@prisma/client';
import { syncArcade } from './arcade';
const db = new PrismaClient();
syncArcade(db)
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
