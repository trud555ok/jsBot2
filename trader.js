const state = require("./state");

function openPosition(price, atr) {

    const size = state.balance / price;

    state.position = {
        entry: price,
        size,
        stop: price - atr * 0.2
    };

    state.balance = 0;

    console.log("OPEN @", price);
}

function closePosition(price) {

    const pos = state.position;

    const value = pos.size * price;

    const profit = value - state.startBalance;

    state.balance = value;
    state.lastTradeProfit = profit;
    state.totalProfit += profit;

    state.trades.push({
        entry: pos.entry,
        exit: price,
        profit
    });

    state.equityCurve.push(state.balance);

    state.position = null;

    console.log("CLOSE @", price, "profit:", profit);
}

exports.updateStrategy = (price, candles, ma, atr) => {

    if (!state.running) return;

    const last = candles[candles.length - 1];
    const prev = candles[candles.length - 2];

    /*
    =====================
    MODE 1
    =====================
    */

    if (state.mode === 1) {

        if (!state.position) {

            const entryLevel = ma + 0.2 * atr;

            if (
                price > entryLevel &&
                state.closedBelowMAAfterStop
            ) {
                openPosition(entryLevel, atr);
            }
        }

        if (state.position) {

            let newStop = ma - 0.2 * atr;

            if (newStop > state.position.stop)
                state.position.stop = newStop;

            if (price <= state.position.stop) {
                closePosition(price);
                state.lastStopMode1 = true;
                state.closedBelowMAAfterStop = false;
            }

            const last2Above =
                candles.slice(-2).every(c => c.close > ma);

            if (last2Above)
                state.mode = 2;
        }

        if (last.close < ma)
            state.closedBelowMAAfterStop = true;
    }

    /*
    =====================
    MODE 2
    =====================
    */

    if (state.mode === 2 && state.position) {

        const trigger =
            prev.close + 0.1 * atr;

        if (price > trigger) {
            state.position.stop =
                Math.max(state.position.stop, prev.close);
        }

        // fast trailing
        if (price - state.position.entry > atr) {

            const fastStop = price - 0.5 * atr;

            if (fastStop > state.position.stop)
                state.position.stop = fastStop;
        }

        if (price <= state.position.stop) {
            state.lastMode2StopCandleHigh = last.high;
            closePosition(price);
        }

        if (!state.position && price < ma)
            state.mode = 1;
    }
};