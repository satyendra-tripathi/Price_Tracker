const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');

async function getDb() {
  const db = await open({
    filename: './tracker.db',
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      css_selector TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      price REAL,
      scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products (id)
    );
  `);

  return db;
}

async function initDb() {
  const db = await getDb();
  
  // Seed initial data if empty
  const products = await db.all('SELECT * FROM products');
  if (products.length === 0) {
    console.log('Seeding initial products...');
    await db.run(`INSERT INTO products (name, url, css_selector) VALUES 
      ('Dummy Product 1 - Amazon Style', 'http://localhost:3000/dummy/1', '.price'),
      ('Dummy Product 2 - Target Style', 'http://localhost:3000/dummy/2', '.price-large')
    `);
  }
}

module.exports = {
  getDb,
  initDb
};
