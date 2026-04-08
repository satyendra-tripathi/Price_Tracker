const express = require('express');
const cors = require('cors');
const { getDb, initDb } = require('./database');
const { initScraper } = require('./scraper');

const app = express();
app.use(cors());
app.use(express.json());

// Dummy endpoints for testing the scraper
app.get('/dummy/1', (req, res) => {
  // Simulate price changes based on the minute
  const price = (19.99 + (Math.random() * 5)).toFixed(2);
  res.send(`
    <html>
      <body>
        <h1>Dummy Product 1</h1>
        <div class="price">$${price}</div>
      </body>
    </html>
  `);
});

app.get('/dummy/2', (req, res) => {
  // Sometimes break the HTML structure to test Error Logging
  const isBroken = Math.random() < 0.3; // 30% chance to break
  const price = (49.99 + (Math.random() * 10)).toFixed(2);
  
  if (isBroken) {
    res.send(`
      <html>
        <body>
          <h1>Dummy Product 2</h1>
          <!-- Missing price-large class -->
          <div>$${price}</div>
        </body>
      </html>
    `);
  } else {
    res.send(`
      <html>
        <body>
          <h1>Dummy Product 2</h1>
          <div class="price-large">$${price}</div>
        </body>
      </html>
    `);
  }
});

// API endpoint that demonstrates Relational JOIN
app.get('/api/price-trends', async (req, res) => {
  const db = await getDb();
  try {
    // We join the products table with the price_history table
    const trends = await db.all(`
      SELECT 
        p.id as product_id,
        p.name as product_name,
        h.price,
        h.scraped_at
      FROM products p
      JOIN price_history h ON p.id = h.product_id
      ORDER BY p.id, h.scraped_at ASC
    `);

    // Grouping the data for frontend Chart.js friendliness
    const grouped = trends.reduce((acc, row) => {
      if (!acc[row.product_id]) {
        acc[row.product_id] = {
          name: row.product_name,
          history: []
        };
      }
      acc[row.product_id].history.push({
        price: row.price,
        timestamp: row.scraped_at
      });
      return acc;
    }, {});

    res.json(grouped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

app.get('/api/products', async (req, res) => {
  const db = await getDb();
  const products = await db.all('SELECT * FROM products');
  res.json(products);
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  await initDb();
  initScraper();
  
  app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
