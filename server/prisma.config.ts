import 'dotenv/config';
import dns from 'node:dns';
import net from 'node:net';
import { defineConfig, env } from 'prisma/config';

dns.setDefaultResultOrder?.('ipv4first');
net.setDefaultAutoSelectFamily?.(false);

export default defineConfig({
  schema: 'src/prisma/schema.prisma',
  migrations: {
    path: 'src/prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
