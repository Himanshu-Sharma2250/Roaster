import 'dotenv/config';
import dns from 'node:dns';
import net from 'node:net';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../prisma/generated/client.ts';

dns.setDefaultResultOrder?.('ipv4first');
net.setDefaultAutoSelectFamily?.(false);

const adapter = new PrismaPg({
  connectionString: process.env['DATABASE_URL']!,
});

export const prisma = new PrismaClient({ adapter });
