const bedrock = require('bedrock-protocol');

let client = null;

function createBot() {
    client = bedrock.createClient({
        host: 'nexuscraft-as8W.aternos.me',
        port: 11460, // Pon aquí el puerto exacto que muestre Aternos al iniciar
        username: 'Raboot_356',
        offline: true
    });

    client.on('spawn', () => {
        console.log('[NPC Bedrock] Conectado y aparecido en el mundo.');
    });

    client.on('close', () => {
        console.log('[NPC Bedrock] Conexión cerrada. Reintentando en 25 segundos...');
        setTimeout(createBot, 25000);
    });

    client.on('error', (err) => {
        console.log(`[NPC Bedrock] Error: ${err.message}`);
    });
}

createBot();
