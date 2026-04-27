const { SMA, ATR } = require('technicalindicators');

exports.calculateMA = (closes) => {
    return SMA.calculate({
        period: 25,
        values: closes
    }).slice(-1)[0];
};

exports.calculateATR = (high, low, close) => {
    return ATR.calculate({
        period: 14,
        high,
        low,
        close
    }).slice(-1)[0];
};