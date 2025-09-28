(async ()=>{
  try {
    const urls = [
      'http://localhost:10000/api/map/nearby-donors?lng=78.4494&lat=17.4086&radius=20000',
      'http://localhost:10000/api/donors/available?lng=78.4494&lat=17.4086&radius=20'
    ];
    for (const u of urls) {
      console.log('GET', u);
      const r = await fetch(u);
      console.log(' status', r.status);
      const t = await r.text();
      try { console.log(' body', JSON.parse(t)); } catch(e){ console.log(' body raw', t); }
      console.log('---');
    }
  } catch (e) { console.error('Error:', e); }
})();
