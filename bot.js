const mineflayer = require('mineflayer');

const CONFIG = {
    host: 'nexuscraft-as8W.aternos.me',
    port: 11460,
    username: 'Bot24_7',
    version: false, // Autodetecta o negocia la versión del servidor
    chestRange: 5,
    cycleIntervalMs: 45000,
    reconnectDelayMs: 25000
};

let currentBot = null;
let actionInterval = null;
let reconnectTimeout = null;
let isStopping = false;

function clearTimers() {
    if (actionInterval) {
        clearInterval(actionInterval);
        actionInterval = null;
    }
    if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
    }
}

function scheduleReconnect(source) {
    if (isStopping || reconnectTimeout) return;
    clearTimers();
    console.log(`[NPC] Conexión cerrada (${source}). Reintentando en ${CONFIG.reconnectDelayMs / 1000}s...`);
    reconnectTimeout = setTimeout(() => {
        reconnectTimeout = null;
        createBot();
    }, CONFIG.reconnectDelayMs);
}

function runNpcCycle(bot) {
    if (!bot || !bot.entity) return;

    (async () => {
        try {
            const chestId = bot.registry?.blocksByName?.chest?.id;
            const chestBlock = chestId
                ? bot.findBlock({
                    matching: chestId,
                    maxDistance: CONFIG.chestRange
                })
                : null;

            if (chestBlock) {
                console.log('[NPC] Interactuando con el contenedor cercano...');
                const chest = await bot.openChest(chestBlock);
                console.log('[NPC] Contenedor abierto.');
                await new Promise((resolve) => setTimeout(resolve, 2000));
                chest.close();
                console.log('[NPC] Contenedor cerrado.');
            } else {
                console.log('[NPC] Aviso: No se detectó ningún contenedor válido cerca.');
            }

            await new Promise((resolve) => setTimeout(resolve, 1000));
            if (!bot || !bot.entity) return;

            bot.setControlState('jump', true);
            setTimeout(() => {
                if (bot && bot.entity) {
                    bot.setControlState('jump', false);
                }
            }, 500);

            console.log('[NPC] Acción anti-inactividad completada con éxito.');
        } catch (err) {
            console.log(`[NPC] Error en el ciclo de ejecución: ${err.message}`);
        }
    })();
}

function createBot() {
    clearTimers();

    if (currentBot) {
        try {
            currentBot.removeAllListeners();
            currentBot.quit();
        } catch (_) {}
        currentBot = null;
    }

    console.log(`[NPC] Conectando a ${CONFIG.host}:${CONFIG.port} como "${CONFIG.username}"...`);

    const bot = mineflayer.createBot({
        host: CONFIG.host,
        port: CONFIG.port,
        username: CONFIG.username,
        version: CONFIG.version
    });

    currentBot = bot;

    bot.once('login', () => {
        if (bot !== currentBot) return;
        console.log('[NPC] Conexión establecida con el servidor de Minecraft.');
    });

    bot.once('spawn', () => {
        if (bot !== currentBot) return;
        console.log('[NPC] El bot ha aparecido correctamente en el mapa.');

        if (actionInterval) clearInterval(actionInterval);
        actionInterval = setInterval(() => runNpcCycle(bot), CONFIG.cycleIntervalMs);
    });

    bot.on('kicked', (reason) => {
        if (bot !== currentBot) return;
        const text = typeof reason === 'object' ? JSON.stringify(reason) : String(reason);
        console.log(`[NPC] Expulsado por el servidor: ${text}`);
        scheduleReconnect('kick');
    });

    bot.once('end', (reason) => {
        if (bot !== currentBot) return;
        scheduleReconnect(reason || 'end');
    });

    bot.on('error', (err) => {
        if (bot !== currentBot) return;
        console.log(`[NPC] Error de red detectado: ${err.message}`);
    });
}

process.on('SIGINT', () => {
    isStopping = true;
    clearTimers();
    if (currentBot) {
        try { currentBot.quit(); } catch (_) {}
    }
    console.log('[NPC] Proceso detenido manualmente.');
    process.exit(0);
});

process.on('SIGTERM', () => {
    isStopping = true;
    clearTimers();
    if (currentBot) {
        try { currentBot.quit(); } catch (_) {}
    }
    console.log('[NPC] Proceso finalizado.');
    process.exit(0);
});

createBot();
           
