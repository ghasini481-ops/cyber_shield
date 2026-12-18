
const https = require('https');
const { URL } = require('url');

// ======================================
// 1. SUSPICIOUS URL PATTERN ANALYSIS
// ======================================

function analyzeUrl(parsed) {
  const reasons = [];
  let score = 0;

  const text = (
    parsed.hostname +
    parsed.pathname +
    parsed.search
  ).toLowerCase();

  const keywords = [
    'login',
    'verify',
    'secure',
    'bank',
    'wallet',
    'account',
    'password',
    'signin',
    'confirm',
    'update',
    'claim',
    'gift',
    'free',
    'payment'
  ];

  const matchedKeywords = keywords.filter(word =>
    text.includes(word)
  );

  if (matchedKeywords.length >= 2) {
    score += 2;

    reasons.push(
      `Suspicious URL keywords detected: ${matchedKeywords.join(', ')}.`
    );
  }

  // IP address check
  const isIpAddress =
    /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname);

  if (isIpAddress) {
    score += 2;
    reasons.push(
      'Website uses an IP address instead of a domain name.'
    );
  }

  // Punycode check
  if (parsed.hostname.includes('xn--')) {
    score += 2;
    reasons.push(
      'Internationalized or punycode domain detected.'
    );
  }

  // Embedded username/password
  if (parsed.username || parsed.password) {
    score += 2;
    reasons.push(
      'URL contains embedded user information.'
    );
  }

  // Subdomain check
  const subdomains = parsed.hostname.split('.');

  if (subdomains.length >= 5) {
    score += 1;
    reasons.push(
      'URL contains an unusually large number of subdomains.'
    );
  }

  // HTTP check
  if (parsed.protocol === 'http:') {
    score += 1;
    reasons.push(
      'Website uses HTTP instead of HTTPS.'
    );
  }

  const analysis = {
    suspicious: score >= 2,
    score,
    matchedKeywords,
    reasons
  };

  console.log('URL PATTERN ANALYSIS:', analysis);

  return analysis;
}

// ======================================
// 2. BUILD FINAL RESULT
// ======================================

function buildResult(source, confirmedThreat, parsed, normalized) {
  const analysis = analyzeUrl(parsed);

  let risk;
  let malicious;
  let reasons = [];

  if (confirmedThreat) {
    risk = 'High';
    malicious = true;

    reasons.push(
      'This URL matched a known threat in the provider database.'
    );

    reasons.push(...analysis.reasons);
  } else if (analysis.suspicious) {
    risk = 'Medium';
    malicious = false;

    reasons.push(
      'No confirmed threat match was returned by the provider.'
    );

    reasons.push(...analysis.reasons);

    reasons.push(
      'This is a pattern-based warning, not a confirmed phishing verdict.'
    );
  } else {
    risk = 'Low';
    malicious = false;

    reasons.push(
      'No threat match returned. This does not guarantee safety.'
    );
  }

  const finalResult = {
    source,
    demo: false,
    risk,
    malicious,
    reasons,
    checkedUrl: normalized
  };

  console.log('FINAL URL CHECK RESULT:', finalResult);

  return finalResult;
}

// ======================================
// 3. URLHAUS REQUEST
// ======================================

function postForm(host, path, data) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams(data).toString();

    const req = https.request(
      {
        hostname: host,
        path,
        method: 'POST',

        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
          'User-Agent': 'CyberShield-Hackathon/1.0'
        },

        timeout: 10000
      },

      res => {
        let raw = '';

        res.on('data', data => {
          raw += data;
        });

        res.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch {
            reject(
              new Error('Invalid URLhaus provider response')
            );
          }
        });
      }
    );

    req.on('error', reject);

    req.on('timeout', () => {
      req.destroy(new Error('URLhaus provider timeout'));
    });

    req.write(body);
    req.end();
  });
}

// ======================================
// 4. MAIN URL CHECK FUNCTION
// ======================================

exports.checkUrl = async input => {
  let parsed;

  // Validate URL
  try {
    parsed = new URL(input);
  } catch {
    throw new Error(
      'Enter a complete URL including https://'
    );
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(
      'Only HTTP/HTTPS URLs are supported'
    );
  }

  const normalized = parsed.href;

  // Run pattern analysis before provider checks
  const analysis = analyzeUrl(parsed);

  console.log('Checking URL:', normalized);

  // ======================================
  // 5. URLHAUS CHECK
  // ======================================

  try {
    const result = await postForm(
      'urlhaus-api.abuse.ch',
      '/v1/url/',
      { url: normalized }
    );

    if (result.query_status === 'ok') {
      return buildResult(
        'URLhaus',
        true,
        parsed,
        normalized
      );
    }

    if (result.query_status === 'no_results') {
      return buildResult(
        'URLhaus',
        false,
        parsed,
        normalized
      );
    }

    console.warn(
      'URLhaus returned an unexpected status:',
      result.query_status
    );

  } catch (error) {
    console.warn(
      'URLhaus unavailable:',
      error.message
    );
  }

  // ======================================
  // 6. GOOGLE SAFE BROWSING CHECK
  // ======================================

  if (process.env.GOOGLE_SAFE_BROWSING_API_KEY) {
    try {
      const key =
        process.env.GOOGLE_SAFE_BROWSING_API_KEY;

      const endpoint =
        `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`;

      const response = await fetch(endpoint, {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          client: {
            clientId: 'cybershield-demo',
            clientVersion: '1.0'
          },

          threatInfo: {
            threatTypes: [
              'MALWARE',
              'SOCIAL_ENGINEERING',
              'UNWANTED_SOFTWARE'
            ],

            platformTypes: [
              'ANY_PLATFORM'
            ],

            threatEntryTypes: [
              'URL'
            ],

            threatEntries: [
              { url: normalized }
            ]
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();

        console.error(
          'Google Safe Browsing error:',
          errorText
        );

        throw new Error(
          `Google Safe Browsing request failed: ${response.status}`
        );
      }

      const data = await response.json();

      const bad =
        Array.isArray(data.matches) &&
        data.matches.length > 0;

      return buildResult(
        'Google Safe Browsing',
        bad,
        parsed,
        normalized
      );

    } catch (error) {
      console.error(
        'Google Safe Browsing unavailable:',
        error.message
      );

      throw new Error(
        'Google Safe Browsing provider unavailable. Check API key, API access and internet connection.'
      );
    }
  }

  // ======================================
  // 7. DEMO MODE
  // ======================================

  if (process.env.DEMO_MODE === 'true') {
    return {
      source: 'Demo heuristic',
      demo: true,

      risk: analysis.suspicious
        ? 'Medium'
        : 'Unknown',

      malicious: false,

      reasons: [
        ...analysis.reasons,
        'Demo-only pattern analysis. Not a real reputation verdict.'
      ],

      checkedUrl: normalized
    };
  }

  // ======================================
  // 8. NO PROVIDER CONFIGURED
  // ======================================

  throw new Error(
    'No URL intelligence provider configured'
  );
};
