import { join } from 'node:path';
import { buildApp } from './app.ts';
import { start } from './platform/index.ts';

await start(buildApp({ webRoot: join(import.meta.dirname, '../../dist/web') }));
