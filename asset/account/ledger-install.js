// Installation support only. No financial data, API responses or session tokens cached.
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')) navigator.serviceWorker.register('ledger-sw.js').catch(()=>{});
