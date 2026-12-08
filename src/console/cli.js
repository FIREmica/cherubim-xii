
import { resolve, sep } from 'node:path';
import { startConsole } from '../../dist/src/console/server.js';

const directory = resolve(
    process.env.CHX_CONSOLE_DIRECTORY ?? 'var/console'
);

if (!directory.startsWith(resolve('var') + sep)) {
    throw new Error('Directorio fuera de var del proyecto');
}

const port = Number(process.env.CHX_CONSOLE_PORT ?? 3186);

if (![3186, 3187].includes(port)) {
    throw new Error('Puerto fuera de alcance');
}

const app = await startConsole({ directory, port });

console.log(
    'CHERUBIM XII — ' + app.origin + ' — local, bajo demanda'
);

for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
        void app.close().then(() => process.exit(0));
    });
}
