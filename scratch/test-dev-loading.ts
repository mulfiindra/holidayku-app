async function testAssets() {
  console.log("Fetching http://localhost:3000/...");
  const t0 = Date.now();
  const res = await fetch("http://localhost:3000/");
  const html = await res.text();
  console.log("HTML fetched in", Date.now() - t0, "ms, length:", html.length);

  // Extract all script and link tags
  const assetRegex = /(src|href)="(\/_next\/[^"]+)"/g;
  let match;
  const assets: string[] = [];
  while ((match = assetRegex.exec(html)) !== null) {
    assets.push(match[2]);
  }

  console.log("Found", assets.length, "Next.js asset chunks");
  for (const asset of assets) {
    const tStart = Date.now();
    try {
      const aRes = await fetch("http://localhost:3000" + asset);
      console.log(`[${aRes.status}] ${Date.now() - tStart}ms -> ${asset.substring(0, 70)}`);
    } catch (err: any) {
      console.error(`[ERR] ${Date.now() - tStart}ms -> ${asset}:`, err.message);
    }
  }
}

testAssets().catch(console.error);
