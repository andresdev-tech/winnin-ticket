import 'dotenv/config';
import { PrismaClient, TicketStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existingBoards = await prisma.board.count();
  if (existingBoards > 0) {
    console.log(`Ya existen ${existingBoards} tabla(s) en la base de datos. Seed omitido.`);
    return;
  }

  const board = await prisma.board.create({
    data: {
      name: 'Rifa Principal #1',
      description: 'Tabla inicial con números del 0 al 100',
      tickets: {
        create: Array.from({ length: 101 }, (_, i) => ({
          number: i,
          status: TicketStatus.DISPONIBLE,
        })),
      },
    },
  });

  console.log(`Tabla inicial creada: "${board.name}" (${board.id}) con 101 números (0 al 100).`);
}

main()
  .catch((error) => {
    console.error('Error en seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
