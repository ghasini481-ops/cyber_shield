const BASE_URL = 'https://api.coingecko.com/api/v3';

const SUPPORTED_COINS = ['bitcoin', 'ethereum'];

exports.getCryptoPrices = async (vsCurrency = 'usd') => {
  try {
    const currency = String(vsCurrency || 'usd').toLowerCase();

    // Keep currency input simple and prevent arbitrary query values.
    if (!/^[a-z]{3,5}$/.test(currency)) {
      throw new Error('Invalid currency. Use a code such as usd or inr.');
    }

    const apiKey = process.env.COINGECKO_API_KEY;

    if (!apiKey) {
      throw new Error('COINGECKO_API_KEY is missing from server/.env');
    }

    const params = new URLSearchParams({
      ids: SUPPORTED_COINS.join(','),
      vs_currencies: currency,
      include_market_cap: 'true',
      include_24hr_vol: 'true',
      include_24hr_change: 'true',
      include_last_updated_at: 'true'
    });

    const response = await fetch(
      `${BASE_URL}/simple/price?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'x-cg-demo-api-key': apiKey
        }
      }
    );

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error('CoinGecko returned an invalid response');
    }

    if (!response.ok) {
      throw new Error(
        data.error || data.status?.error_message ||
        `CoinGecko API request failed: HTTP ${response.status}`
      );
    }

    const formatCoin = (coinId, symbol, name) => {
      const item = data[coinId];

      if (!item || typeof item[currency] !== 'number') {
        throw new Error(`Price data unavailable for ${name}`);
      }

      return {
        id: coinId,
        name,
        symbol,
        price: item[currency],
        currency,
        marketCap: item[`${currency}_market_cap`] ?? null,
        volume24h: item[`${currency}_24h_vol`] ?? null,
        change24h: item[`${currency}_24h_change`] ?? null,
        lastUpdatedAt: item.last_updated_at
          ? new Date(item.last_updated_at * 1000).toISOString()
          : null
      };
    };

    return {
      success: true,
      source: 'CoinGecko',
      currency,
      prices: {
        bitcoin: formatCoin('bitcoin', 'BTC', 'Bitcoin'),
        ethereum: formatCoin('ethereum', 'ETH', 'Ethereum')
      }
    };
  } catch (error) {
    console.error('CoinGecko Price Error:', error.message);
    throw new Error(error.message || 'Unable to fetch cryptocurrency prices');
  }
};

exports.getCryptoPrice = async (coinId, vsCurrency = 'usd') => {
  const result = await exports.getCryptoPrices(vsCurrency);
  const coin = String(coinId || '').toLowerCase();

  if (!SUPPORTED_COINS.includes(coin)) {
    throw new Error('Supported coins: bitcoin and ethereum');
  }

  return result.prices[coin];
};
