import { execSync } from 'node:child_process';

function run(command) {
  console.log(`> ${command}`);
  execSync(command, { stdio: 'inherit' });
}

run('npx prisma generate');

if (process.env.DATABASE_URL && process.env.SKIP_PRISMA_MIGRATE !== 'true') {
  console.log('DATABASE_URL detected — applying production migrations via prisma migrate deploy...');
  run('npx prisma migrate deploy');
} else {
  console.log('Skipping prisma migrate deploy (DATABASE_URL not set or SKIP_PRISMA_MIGRATE=true).');
}

run('npx nest build');
