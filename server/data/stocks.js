// Stocks: server logic and supporting functions.
// NSE stocks available through Yahoo Finance's .NS ticker suffix.
// Note: Tata Motors demerged in Oct 2025. The old TATAMOTORS ticker is gone:
// passenger vehicles now trade as TMPV and commercial vehicles as TMCV.
const stocks = [
  ['RELIANCE', 'Reliance Industries'],
  ['TCS', 'Tata Consultancy Services'],
  ['INFY', 'Infosys'],
  ['HDFCBANK', 'HDFC Bank'],
  ['ICICIBANK', 'ICICI Bank'],
  ['AXISBANK', 'Axis Bank'],
  ['TMPV', 'Tata Motors Passenger Vehicles'],
  ['TMCV', 'Tata Motors (Commercial Vehicles)'],
  ['SBIN', 'State Bank of India'],
  ['WIPRO', 'Wipro'],
  ['ITC', 'ITC Limited']
].map(([symbol, name]) => ({ symbol, name, exchange: 'NSE' }));

// Symbols that older accounts may still hold, mapped to their current ticker,
// so legacy holdings keep showing a live value and can still be sold.
stocks.aliases = { TATAMOTORS: 'TMPV' };
stocks.resolveSymbol = symbol => stocks.aliases[symbol] || symbol;

module.exports = stocks;
