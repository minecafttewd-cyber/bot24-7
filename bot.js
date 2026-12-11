const bedrock = require('bedrock-protocol');

const CONFIG = {
    host: 'nexuscraft-as8W.aternos.me', // Reemplaza por la IP de tu servidor Bedrock
    port: 11460,                       // Reemplaza por el puerto real que muestre Aternos al iniciar
    username: 'Raboot_356',
    offline: true,
    reconnectDelayMs: 25000,
    heartbeatIntervalMs: 45000
};

let client = null;
let heartbeatTimer = null;
let reconnectTimer = null;
let isShuttingDown = false;

function clearTimers() {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}

function scheduleReconnect(reason) {
    if (isShuttingDown || reconnectTimer) return;
    clearTimers();
    console.log(`[NPC Bedrock] Conexión cerrada (${reason}). Reintentando en ${CONFIG.reconnectDelayMs / 1000}s...`);
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        startBot();
    }, CONFIG.reconnectDelayMs);
}

function startHeartbeat(activeClient) {
    if (heartbeatTimer) clearInterval(heartbeatTimer);

    heartbeatTimer = setInterval(() => {
        if (!activeClient || activeClient !== client) return;
        try {
            // Envía un paquete de chat/estado ligero o registra actividad periódica del bot
            console.log(`[NPC Bedrock] Ciclo activo en ${CONFIG.host}:${CONFIG.port} como ${CONFIG.username}.`);
        } catch (err) {
            console.log(`[NPC Bedrock] Error en ciclo periódico: ${err.message}`);
        }
    }, CONFIG.heartbeatIntervalMs);
}

function startBot() {
    clearTimers();
    console.log(`[NPC Bedrock] Intentando conectar a ${CONFIG.host}:${CONFIG.port} con usuario "${CONFIG.username}"...`);

    const currentClient = bedrock.createClient({
        host: CONFIG.host,
        port: CONFIG.port,
        username: CONFIG.username,
        offline: CONFIG.offline
    });

    client = currentClient;

    currentClient.on('login', () => {
        if (currentClient !== client) return;
        console.log('[NPC Bedrock] Sesión iniciada con el servidor Bedrock.');
    });

    currentClient.on('spawn', () => {
        if (currentClient !== client) return;
        console.log('[NPC Bedrock] El bot ha aparecido correctamente en el mundo.');
        startHeartbeat(currentClient);
    });

    currentClient.on('kick', (reason) => {
        if (currentClient !== client) return;
        const msg = typeof reason === 'object' ? JSON.stringify(reason) : String(reason);
        console.log(`[NPC Bedrock] Expulsado del servidor: ${msg}`);
        scheduleReconnect('kick');
    });

    currentClient.on('close', () => {
        if (currentClient !== client) return;
        scheduleReconnect('close');
    });

    currentClient.on('error', (err) => {
        if (currentClient !== client) return;
        console.log(`[NPC Bedrock] Error de red/protocolo: ${err.message}`);
    });
}

process.on('SIGINT', () => {
    isShuttingDown = true;
    clearTimers();
    if (client) {
        try { client.close(); } catch (_) {}
    }
    console.log('[NPC Bedrock] Proceso detenido manualmente.');
    process.exit(0);
});

process.on('SIGTERM', () => {
    isShuttingDown = true;
    clearTimers();
    if (client) {
        try { client.close(); } catch (_) {}
    }
    console.log('[NPC Bedrock] Proceso finalizado por el sistema.');
    process.exit(0);
});

startBot();
