const { readFileSync } = require('node:fs');
const { prisma } = require('../dist/src/db/prisma');
const { hashPassword } = require('../dist/src/services/password.service');

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || process.stdin.isTTY) {
    throw new Error('Indica el correo de una cuenta existente y envía la contraseña mediante stdin.');
  }
  const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
  const passwordHash = await hashPassword(password);
  await prisma.user.update({ where: { email }, data: { passwordHash }, select: { id: true } });
  console.log('Contraseña asignada.');
}

main()
  .catch((error) => {
    console.error(error.code === 'P2025' ? 'No existe una cuenta con ese correo.' : error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
