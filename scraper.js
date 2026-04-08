const cron = require('node-cron');
const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const { getDb } = require('./database');

async function scrapeProducts() {
  const db = await getDb();
  console.log('[Scraper] Starting background scraping job...');
  
  const products = await db.all('SELECT * FROM products');
  
  for (const product of products) {
    try {
      console.log(`[Scraper] Fetching ${product.name} at ${product.url}...`);
      const { data } = await axios.get(product.url);
      const $ = cheerio.load(data);
      
      const priceText = $(product.css_selector).text().trim();
      
      if (!priceText) {
        throw new Error(`CSS Selector '${product.css_selector}' did not match any elements or returned empty. DOM format may have changed.`);
      }

      // Extract numeric value from price text (e.g. "$19.99" -> 19.99)
      const numericPrice = parseFloat(priceText.replace(/[^0-9.-]+/g, ''));
      
      if (isNaN(numericPrice)) {
        throw new Error(`Could not parse price from text '${priceText}'`);
      }

      // Insert into price history
      await db.run(
        'INSERT INTO price_history (product_id, price) VALUES (?, ?)',
        [product.id, numericPrice]
      );
      console.log(`[Scraper] Success: recorded price $${numericPrice} for ${product.name}`);
      
    } catch (error) {
      // Graceful error logging
      const errorMsg = `[${new Date().toISOString()}] Scraper Error for product ID ${product.id} (${product.name}): ${error.message}\n`;
      console.error(errorMsg);
      fs.appendFileSync(path.join(__dirname, 'scraper-errors.log'), errorMsg);
    }
  }
  console.log('[Scraper] Finished background scraping job.');
}

function initScraper() {
  // Run every 2 hours in real life, but for testing we'll run it every 1 minute
  // "0 */2 * * *" is every 2 hours. Let's use every 1 minute "* * * * *" for demonstration.
  cron.schedule('* * * * *', () => {
    scrapeProducts().catch(err => {
      console.error('Fatal crash in background scraper job:', err);
    });
  });
  console.log('[Scraper] Cron job scheduled.');
  
  // Also run immediately on boot
  scrapeProducts();
}

module.exports = { initScraper };
