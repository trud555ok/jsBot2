import { getCandles } from './binance.js';
import { sendTelegramMessage } from './server.js';

export let balance = 1000;
export let tradingMode = 'Mode 1';
export let currentPosition = null;
export let lastProfit = 0;
export let totalProfit = 0;
let waitForPriceBelowMA = false;
let isRunning = false;



export async function tradingLoop(io) {
  if (isRunning) return;
  isRunning = true;
  try {
          const candles = await getCandles();
          const closePrices = candles.map(c => c.close);

          const ma25 = closePrices.slice(-25).reduce((a,b)=>a+b,0)/25;
          const atr14 = calculateATR(candles, 14);
          const currentPrice = closePrices[closePrices.length-1];


    
    // синхронізація стану ринку
    // waitForPriceBelowMA = currentPrice > ma25;

    // if (currentPrice < ma25) {
    //     tradingMode = 'Mode 1';
    // } else {
    //     tradingMode = 'Mode 2';
    // }

    // --- Режим 1 ---
    if (tradingMode === 'Mode 1') {
      if (!currentPosition && (!waitForPriceBelowMA || currentPrice < ma25)) {
        if (currentPrice >= ma25 + 0.1*atr14) {
          const stake = balance; // вся сума балансу
          currentPosition = {
            entry: currentPrice,
            stop: ma25 - 0.1*atr14,
            stake,
            quantity: stake / currentPrice,
            movedByRule1: false,
            movedByRule2: false
          };
          sendTelegramMessage(`Позиція відкрита в Режимі 1 на рівні ${currentPosition.entry}`);
        }
      }


      // ===== TRAILING LOGIC MODE 1 (ATR RULE) =====
        if (currentPosition) {

          const atrMoveLevel = currentPosition.entry + atr14;
          const newStopRule1 = currentPrice - 0.5 * atr14;

          if (!currentPosition.movedByRule1 && currentPrice >= atrMoveLevel && newStopRule1 > currentPosition.stop) {
            currentPosition.stop = newStopRule1;
            currentPosition.movedByRule1 = true;

            sendTelegramMessage(`Режим1: Stop перенесено по ATR → ${currentPosition.stop.toFixed(2)}`);
          }
        }



      if (currentPosition && currentPrice <= currentPosition.stop) {
        lastProfit = (currentPrice - currentPosition.entry) * currentPosition.quantity;
        balance += lastProfit;
        totalProfit += lastProfit;
        sendTelegramMessage(`Позиція закрита в Режимі 1 по stop ${currentPrice}. Profit: ${lastProfit.toFixed(2)} USDT`);
        currentPosition = null;
        waitForPriceBelowMA = true;
      }

      if (waitForPriceBelowMA && currentPrice < ma25) {
        waitForPriceBelowMA = false;
      }

      // Перехід у Mode 2
      const closedCloses = closePrices.slice(0, -1);

      const lastTwoClosed = closedCloses.slice(-2);

      if (lastTwoClosed.every(p => p > ma25)) {
        tradingMode = 'Mode 2';
        }

    } else if (tradingMode === 'Mode 2') {   // --- Mode 2  ---
              if (!currentPosition) {
                const entryLevel = closePrices[closePrices.length-3] + 0.1*atr14;
                
                if (currentPrice >= entryLevel) {
                const stake = balance; // вся сума балансу

                currentPosition = {
                    entry: currentPrice,
                    stop: closePrices[closePrices.length-3],
                    stake,
                    quantity: stake / currentPrice,
                    movedByRule1: false,
                    movedByRule2: false
                };

                sendTelegramMessage(`Позиція відкрита в Режимі 2 над передостаньою свічкою на рівні ${currentPrice}`);
                }
              }

              // ===== TRAILING LOGIC MODE 2 =====
        if (currentPosition) {

          const closedCloses = closePrices.slice(0, -1);
          const lastTwoClosed = closedCloses.slice(-2);
          const thirdLastClose = closePrices[closePrices.length-3];

          const rule2Trigger = lastTwoClosed.every(p => p > ma25) && currentPrice >= thirdLastClose + 0.1 * atr14;

          if (rule2Trigger) {

            const newStopRule2 = thirdLastClose;

            if (newStopRule2 > currentPosition.stop) {
              currentPosition.stop = newStopRule2;
              currentPosition.movedByRule2 = true;

              sendTelegramMessage(`Stop встановлено на рівні закриття передостаньої свічки → ${currentPosition.stop.toFixed(2)}`);
            }
          }
        }

      if (currentPosition && currentPrice <= currentPosition.stop) {
        lastProfit = (currentPrice - currentPosition.entry) * currentPosition.quantity;
        balance += lastProfit;
        totalProfit += lastProfit;
        sendTelegramMessage(`Закрито позицію в Режимі 2 по стопу ${currentPrice}. Profit: ${lastProfit.toFixed(2)} USDT`);
        currentPosition = null;
      }

      if (currentPosition && currentPrice < ma25) tradingMode = 'Mode 1';
    }

    // --- Відправка даних на фронтенд ---
    io.emit('update', {
      price: currentPrice,
      balance,
      ma25,
      atr14,
      mode: tradingMode,
      lastProfit,
      totalProfit
    });

  } catch(e) {
    console.error(e);
  }

  isRunning = false;
  setTimeout(()=>tradingLoop(io), 1000);
}

function calculateATR(candles, period = 14) {
  let trs = [];
  for (let i=1; i<candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i-1].close),
      Math.abs(candles[i].low - candles[i-1].close)
    );
    trs.push(tr);
  }
  return trs.slice(-period).reduce((a,b)=>a+b,0)/period;
}