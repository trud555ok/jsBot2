import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import TelegramBot from 'node-telegram-bot-api';
import { tradingLoop, balance, lastProfit, totalProfit, tradingMode } from './bot.js';

import dotenv from 'dotenv';
dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const TELEGRAM_TOKEN = '8741102973:AAHpDqtksSub-ghjAoOGgkqXhb1A053aqwU';
const CHAT_ID = 732140356;
const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

export function sendTelegramMessage(text) {
  bot.sendMessage(CHAT_ID, text);
}

let tradingEnabled = false;

bot.onText(/\/startbot/, () => {
  if (!tradingEnabled) {
    tradingEnabled = true;
    tradingLoop(io);
    sendTelegramMessage("Trading bot started");
  }
});

bot.onText(/\/stopbot/, () => {
  tradingEnabled = false;
  sendTelegramMessage("Trading bot stopped");
});

bot.onText(/\/balance/, () => {
  sendTelegramMessage(`Balance: ${balance.toFixed(2)} USDT`);
});

bot.onText(/\/lastprofit/, () => {
  sendTelegramMessage(`Last profit: ${lastProfit.toFixed(2)} USDT`);
});

bot.onText(/\/price/, () => {
  sendTelegramMessage(`Current SOL price: see web interface`);
});

bot.onText(/\/ma/, () => {
  sendTelegramMessage(`MA(25): see web interface`);
});

bot.onText(/\/atr/, () => {
  sendTelegramMessage(`ATR(14): see web interface`);
});

bot.onText(/\/totalprofit/, () => {
  sendTelegramMessage(`Total profit: ${totalProfit.toFixed(2)} USDT`);
});

app.use(express.static('public'));

server.listen(3000, () => console.log('Server started on port 3000'));