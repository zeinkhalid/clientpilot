import { seedDemoData } from "../src/lib/seed-data";
import { prisma } from "../src/lib/prisma";

async function main() {
  const result = await seedDemoData(true);
  console.log(result.message);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
