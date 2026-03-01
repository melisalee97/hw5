#!/usr/bin/env node
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const { fetchChannelData } = require('../server/youtube');

async function main() {
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.REACT_APP_YOUTUBE_API_KEY;
  if (!apiKey) {
    console.error('YOUTUBE_API_KEY not set. Add it to .env and enable YouTube Data API v3.');
    process.exit(1);
  }
  console.log('Downloading 10 videos from https://www.youtube.com/@veritasium...');
  const data = await fetchChannelData('https://www.youtube.com/@veritasium', 10);
  const outPath = path.join(__dirname, '..', 'public', 'veritasium_channel_data.json');
  fs.writeFileSync(outPath, JSON.stringify(data, null, 2));
  console.log(`Saved to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
