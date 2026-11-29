/* Billing V3 report palette adapted to ledger charts; visual options only. */
(() => {
  if (typeof Chart === 'undefined' || typeof Chart.register !== 'function') return;
  const palette = ['#a78bfa','#2dd4bf','#60a5fa','#fbbf24','#f472b6','#fb923c'];
  const semantic = label => ({income:'#2dd4bf',expense:'#fb7185',cash:'#60a5fa',online:'#a78bfa',net:'#fbbf24',savings:'#fbbf24',cashflow:'#a78bfa'})[String(label || '').toLowerCase()];
  function applyPalette(chart) {
      const labels = chart.data.labels || [];
      chart.data.datasets.forEach((ds,i) => {
        const type = ds.type || chart.config.type;
        const colour = semantic(ds.label) || palette[i % palette.length];
        if (type === 'pie' || type === 'doughnut') {
          ds.backgroundColor ??= labels.map((label,n) => semantic(label) || palette[n % palette.length]);
          ds.borderColor ??= '#182438';
          ds.borderWidth ??= 1;
        } else if (type === 'bar') {
          ds.backgroundColor ??= ds.label ? colour : labels.map((label,n) => semantic(label) || palette[n % palette.length]);
          ds.borderRadius ??= 5;
          ds.maxBarThickness ??= 34;
        } else {
          ds.borderColor ??= colour;
          ds.backgroundColor ??= colour + '26';
          ds.pointBackgroundColor ??= colour;
        }
      });
  }
  Chart.register({
    id: 'rsLedgerBillingPalette',
    beforeInit(chart) {
      const options = chart.config.options;
      options.color ??= '#adbed7';
      options.borderColor ??= '#94a3b824';
      applyPalette(chart);
    },
    beforeUpdate: applyPalette
  });
})();
