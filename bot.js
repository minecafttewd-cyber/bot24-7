const mineflayer = require('mineflayer');

const CONFIG = {
  host: 'nexuscraft-as8W.aternos.me',
  port: 11460,
  username: 'Bot24_7',
  auth: 'offline',
  version: false
};

let botInstance = null;
let moveTimer = null;

function clearMoveTimer() {
  if (moveTimer) {
    clearInterval(moveTimer);
    moveTimer = null;
  }
}

function launchBot() {
  clearMoveTimer();

  const bot = mineflayer.createBot({
    host: CONFIG.host,
    port: CONFIG.port,
    username: CONFIG.username,
    auth: CONFIG.auth,
    version: CONFIG.version
  });

  botInstance = bot;
  console.log(`[NPC] Intentando entrar a ${CONFIG.host}:${CONFIG.port} como ${CONFIG.username}...`);

  bot.on('login', () => {
    console.log('[NPC] Login completado.');
  });

  bot.once('spawn', () => {
    console.log('[NPC] Spawn listo en el mundo.');

    moveTimer = setInterval(() => {
      if (!bot.entity) return;
      bot.setControlState('jump', true);
      setTimeout(() => {
        if (bot.entity) bot.setControlState('jump', false);
      }, 350);
    }, 25000);
  });

  bot.on('kicked', (reason) => {
    console.log('[NPC] Expulsado:', typeof reason === 'object' ? JSON.stringify(reason) : reason);
  });

  bot.on('error', (err) => {
    console.log('[NPC] Error:', err.message);
  });

  bot.once('end', (reason) => {
    clearMoveTimer();
    console.log(`[NPC] Desconectado (${reason || 'sin motivo'}). Reintentando en 20s...`);
    setTimeout(launchBot, 20000);
  });
}

launchBot();
