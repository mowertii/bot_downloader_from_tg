require('dotenv').config();
const { Telegraf } = require('telegraf');
const fs = require('fs');
const axios = require('axios');

const BOT_TOKEN = process.env.BOT_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID;
const DOWNLOAD_PATH = process.env.DOWNLOAD_PATH;

// Проверка переменных
if (!BOT_TOKEN || !CHANNEL_ID || !DOWNLOAD_PATH) {
  throw new Error('Не указаны обязательные переменные в .env!');
}

// Проверка и создание папки
if (!fs.existsSync(DOWNLOAD_PATH)) {
  fs.mkdirSync(DOWNLOAD_PATH, { recursive: true });
}

const bot = new Telegraf(BOT_TOKEN);

// Логируем все сообщения из канала
bot.on('channel_post', async (ctx) => {
  console.log('Получено сообщение:', ctx.update.channel_post);
  if (ctx.update.channel_post.document) {
    try {
      const fileId = ctx.update.channel_post.document.file_id;
      const fileName = ctx.update.channel_post.document.file_name;
      console.log(`Попытка скачать файл: ${fileName}`);

      const fileInfo = await ctx.telegram.getFile(fileId);
      const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${fileInfo.file_path}`;
      console.log('URL файла:', fileUrl);

      const response = await axios({
        method: 'GET',
        url: fileUrl,
        responseType: 'stream',
        timeout: 30000,
      });

      const filePath = `${DOWNLOAD_PATH}${fileName}`;
      response.data.pipe(fs.createWriteStream(filePath));
      console.log(`Файл ${fileName} успешно сохранён в ${filePath}`);
    } catch (err) {
      console.error('Ошибка:', err.message);
    }
  }
});

// Явный запуск бота с обработкой ошибок
bot.launch().then(() => {
  console.log(`Бот запущен и слушает канал ${CHANNEL_ID}...`);
}).catch(err => {
  console.error('Ошибка запуска бота:', err);
});

// Обработка остановки (Ctrl+C)
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
