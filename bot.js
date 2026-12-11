const mineflayer = require('mineflayer');

const HOST = 'nexuscraft-as8W.aternos.me';
const PORT = 11460;
const USERNAME = 'Bot24_7';

let bot = null;
let afkInterval = null;
let reconnectTimer = null;

function stopAfkLoop() {
  if (afkInterval) {
    clearInterval(afkInterval);
    afkInterval = null;
  }
}

function connectBot() {
  stopAfkLoop();

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  console.log(`[BOT] Conectando a ${HOST}:${PORT} como ${USERNAME}...`);

  bot = mineflayer.createBot({
    host: HOST,
    port: PORT,
    username: USERNAME,
    auth: 'offline',
    version: false
  });

  bot.once('login', () => {
    console.log('[BOT] Sesión iniciada en el servidor.');
  });

  bot.once('spawn', () => {
    console.log('[BOT] El bot apareció en el mundo.');

    afkInterval = setInterval(() => {
      if (!bot || !bot.entity) return;

      try {
        bot.setControlState('jump', true);
        setTimeout(() => {
          if (bot && bot.entity) {
            bot.setControlState('jump', false);
          }
        }, 400);

        const yaw = bot.entity.yaw + 0.5;
        bot.look(yaw, bot.entity.pitch, false);
        console.log('[BOT] Acción anti-AFK ejecutada.');
      } catch (err) {
        console.log(`[BOT] Aviso en rutina AFK: ${err.message}`);
      }
    }, 30000);
  });

  bot.on('kicked', (reason) => {
    const text = typeof reason === 'object' ? JSON.stringify(reason) : String(reason);
    console.log(`[BOT] Expulsado del servidor: ${text}`);
  });

  bot.on('error', (err) => {
    console.log(`[BOT] Error de conexión: ${err.message}`);
  });

  bot.once('end', (reason) => {
    stopAfkLoop();
    console.log(`[BOT] Desconectado (${reason || 'fin de sesión'}). Reintentando en 20s...`);
    reconnectTimer = setTimeout(connectBot, 20000);
  });
}

connectBot();

