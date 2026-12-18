
const BASE_URL = 'https://api.blockchain.info/explorer-gateway-kt';

async function apiRequest(path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = process.env.BLOCKCHAIN_EXPLORER_API_KEY;

  if (apiKey) headers['X-Explorer-Auth-Key'] = apiKey;

  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error ||
      `Blockchain.com API error: ${response.status}`);
  }

  return data;
}

exports.checkWallet = async (address, chain = 'ethereum') => {
  try {
    address = String(address || '').trim();
    chain = String(chain || 'ethereum').toLowerCase();

    if (!address) throw new Error('Please enter a wallet address');

    if (!['bitcoin', 'ethereum'].includes(chain)) {
      throw new Error('Supported chains: Bitcoin and Ethereum');
    }

    // BITCOIN
    if (chain === 'bitcoin') {
      const validBitcoin =
        /^(1[a-km-zA-HJ-NP-Z1-9]{25,34}|3[a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-zA-HJ-NP-Z0-9]{11,71})$/i;

      if (!validBitcoin.test(address)) {
        throw new Error('Invalid Bitcoin wallet address');
      }

      const wallet = await apiRequest('/btc/address', { address });

      const txData = await apiRequest('/btc/address/transactions', {
        address,
        limit: 10,
        offset: 0
      });

      const transactions = (txData.transactions || []).map(tx => {
        const inputs = tx.inputs || [];
        const outputs = tx.outputs || [];

        const walletInputs = inputs.filter(
          input => input.address?.toLowerCase() === address.toLowerCase()
        );

        const walletOutputs = outputs.filter(
          output => output.address?.toLowerCase() === address.toLowerCase()
        );

        const sent = walletInputs.reduce(
          (sum, input) => sum + BigInt(input.value || 0), 0n
        );

        const received = walletOutputs.reduce(
          (sum, output) => sum + BigInt(output.value || 0), 0n
        );

        let direction = 'unknown';
        let amount = received;

        if (sent > 0n && received > 0n) {
          direction = 'self';
          amount = received;
        } else if (sent > 0n) {
          direction = 'outgoing';
          amount = sent;
        } else if (received > 0n) {
          direction = 'incoming';
          amount = received;
        }

        return {
          hash: tx.txId || null,
          timestamp: tx.time
            ? new Date(tx.time * 1000).toISOString()
            : null,
          direction,
          amount: amount.toString(),
          amountUnit: 'satoshi',
          status: tx.blockHeight ? 'confirmed' : 'pending',
          blockHeight: tx.blockHeight ?? null,
          fee: tx.fee ?? null,
          explorerUrl: tx.txId
            ? `https://www.blockchain.com/explorer/transactions/btc/${tx.txId}`
            : null
        };
      });

      return {
        success: true,
        source: 'Blockchain.com',
        demo: false,
        chain: 'bitcoin',
        address,
        balance: String(wallet.confirmed ?? 0),
        unconfirmedBalance: String(wallet.unconfirmed ?? 0),
        balanceUnit: 'satoshi',
        transactionCount: wallet.txCount ?? 0,
        totalReceived: String(wallet.received ?? 0),
        transactions,
        note: 'Public blockchain data only. Wallet activity does not identify its owner or prove fraud.'
      };
    }

    // ETHEREUM
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      throw new Error('Invalid Ethereum wallet address');
    }

    const wallet = await apiRequest('/eth/address', {
      network: 'ETH',
      address,
      page: 0,
      size: 10
    });

    const transactions = (wallet.transactions || []).map(tx => {
      let direction = 'unknown';

      if (tx.from?.toLowerCase() === address.toLowerCase()) {
        direction = 'outgoing';
      } else if (tx.to?.toLowerCase() === address.toLowerCase()) {
        direction = 'incoming';
      }

      return {
        hash: tx.hash || null,
        timestamp: tx.timestamp
  ? new Date(
      Number(tx.timestamp) > 1000000000000
        ? Number(tx.timestamp)
        : Number(tx.timestamp) * 1000
    ).toISOString()
  : null,
        direction,
        amount: String(tx.value ?? '0'),
        amountUnit: 'wei',
        status: tx.success === true
          ? 'confirmed'
          : tx.success === false
            ? 'failed'
            : 'unknown',
        from: tx.from || null,
        to: tx.to || null,
        success: tx.success ?? null,
        blockNumber: tx.blockNumber ?? null,
        explorerUrl: tx.hash
          ? `https://etherscan.io/tx/${tx.hash}`
          : null
      };
    });

    return {
      success: true,
      source: 'Blockchain.com',
      demo: false,
      chain: 'ethereum',
      address,
      balance: String(wallet.balance ?? '0'),
      balanceUnit: 'wei',
      transactionCount: Number(wallet.transactionCount || 0),
      totalReceived: wallet.totalReceived ?? null,
      totalSent: wallet.totalSent ?? null,
      transactions,
      note: 'Public blockchain data only. Wallet activity does not identify its owner or prove fraud.'
    };

  } catch (error) {
    console.error('Blockchain.com Wallet Error:', error.message);
    throw new Error(error.message || 'Wallet lookup failed');
  }
};
