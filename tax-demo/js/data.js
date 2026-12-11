/* Sample data. Deterministic, so the same deposits appear on every load. */
(function () {
  const ACCOUNTS = ['Northwind LLC', 'Maple LLC', 'Sample affiliate 123', 'Sample affiliate 124'];
  const ASSETS = {
    ETH: { symbol: 'ETH_R', name: 'ETH_R | Ethereum Regnet', network: 'Ethereum Regnet', price: 3120.4 },
    SOL: { symbol: 'SOL_R', name: 'SOL_R', network: 'Solana Regnet', price: 148.25 },
    BTC: { symbol: 'BTC_R', name: 'BTC_R', network: 'Bitcoin Regnet', price: 65733.59 },
  };

  const hex = (seed, len = 40) => {
    let s = seed * 2654435761 % 4294967296, out = '';
    while (out.length < len) { s = (s * 1664525 + 1013904223) % 4294967296; out += Math.floor(s / 65536).toString(16).padStart(4, '0'); }
    return out.slice(0, len);
  };
  const deposit = (i, id, date, asset, qty, account, lots) => ({ id: id || '0x' + hex(i + 7), date, asset, qty, account, lots: lots || [] });

  // The eight "missing basis" deposits shown in the design.
  const deposits = [
    ['x7be41d90a3c85f26e50b2fd1', '2026-07-10', 'ETH', 0.123, 0],
    ['7be41d90a3c8550b2fd19a7e3', '2026-07-10', 'SOL', 10994987.3, 0],
    ['x7be41d90a3c85f26e58d41b6', '2026-07-10', 'ETH', 0.123, 0],
    ['0x7be41d90a3c85f26e77a02e', '2026-07-10', 'SOL', 22663260503.024, 0],
    ['0x7be41d90a3c85f26e1b93c4', '2026-07-10', 'ETH', 10994987.3, 0],
    ['0x7be41d90a3c85f26e64f8d0', '2026-07-10', 'SOL', 0.123, 1],
    ['0x7be41d90a3c85f26e2e5a19', '2026-06-17', 'ETH', 10994987.3, 1],
    ['0x7be41d90a3c85f26e90bd57', '2026-04-16', 'BTC', 1.65675757, 2],
  ].map((r, i) => deposit(i, r[0], r[1], r[2], r[3], ACCOUNTS[r[4]]));

  // 1,025 deposits that already have a client-provided basis.
  for (let i = 0; i < 1025; i++) {
    const date = new Date(Date.UTC(2026, 5, 10) - Math.floor(i / 3) * 86400000).toISOString().slice(0, 10);
    const asset = ['ETH', 'SOL', 'BTC'][i % 3];
    const qty = Math.round((((i * 7919) % 5000) / 100 + 0.25) * 1000) / 1000;
    deposits.push(deposit(i + 100, null, date, asset, qty, ACCOUNTS[(i * 5) % 4], [{ qty, cost: Math.round(qty * ASSETS[asset].price * 0.8 * 100) / 100, date }]));
  }

  const doc = (year, type, account) => ({ id: `${year}-${type.replace(' ', '')}-${account.replace(/\s/g, '')}`, year, type, account, issued: `${year + 1}-01-31` });
  const documents = [
    doc(2025, '1099 DA', 'Sample test'), doc(2025, '1099 MISC', 'Sample test 2'), doc(2025, '1099 MISC', 'Maple LLC34'),
    doc(2024, '1099 DA', 'Sample test'), doc(2024, '1099 DA', 'Sample test 2'), doc(2024, '1099 MISC', 'Maple LLC34'),
    doc(2023, '1099 DA', 'Sample test'), doc(2023, '1099 DA', 'Sample test 2'),
  ];

  const users = ['Olivia Colman', 'John Cruise', 'Mia Davis', 'Dave Loren', 'Eric Grant', 'Kate Simpson', 'Jessica Potter', 'Lauryn Hill']
    .map(name => ({ name, email: name.toLowerCase().replace(' ', '.') + '@example.com' }));

  // Tax certifications. No `expires` = nothing stored; `invalid` lists fields with wrong data.
  const cert = (type, expires, invalid) => ({ type, expires: expires || null, invalid: invalid || [] });
  const account = (name, certs, open) => ({ account: name, entity: 'Anchorage Digital Bank', certs, open });
  const certifications = [
    account('Maple LLC', [cert('CARF', '2028-12-31'), cert('W-8BEN', '2029-01-12')]),
    account('Northwind LLC', [cert('CARF', '2028-12-31'), cert('W-9', '2026-11-30')]), // expired
    account('Sample affiliate 123', [cert('CARF', '2028-06-30'), cert('W-9')], true), // one never provided
    account('Sample affiliate 124', [cert('CARF', '2029-03-15', ['Tax ID']), cert('W-9', '2028-09-01')]), // wrong data
    account('Cedar LLC', [cert('CARF'), cert('W-8BEN-E')]), // nothing on file
  ];

  const methods = {
    HIFO: 'HIFO - Highest In, First Out', FIFO: 'FIFO - First In, First Out',
    LIFO: 'LIFO - Last In, First Out', LOFO: 'LOFO - Lowest In, First Out',
  };

  const history = [
    { kind: 'Default method', verb: 'changed', date: '2026-07-21', next: 'HIFO', prev: 'FIFO' },
  ];

  window.DATA = {
    ACCOUNTS, ASSETS, deposits, documents, users, certifications, methods, history,
    overrideAccounts: ['Maple LLC9', 'Willow LLC9', 'Northwind LLC', 'Cedar LLC'],
    onDeliveryList: ['john.cruise@example.com', 'mia.davis@example.com'],
    actor: 'name.lastname@example.com',
  };
})();
