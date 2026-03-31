const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_FILE = path.join(__dirname, 'inventory.db');

let db;

const SEED_PRODUCTS = [
  { name: 'Apple iPhone 15', category: 'Electronics', price: 999.99, quantity: 45, sku: 'ELEC-001' },
  { name: 'Samsung 4K TV 55"', category: 'Electronics', price: 599.99, quantity: 12, sku: 'ELEC-002' },
  { name: 'Sony WH-1000XM5 Headphones', category: 'Electronics', price: 349.99, quantity: 30, sku: 'ELEC-003' },
  { name: 'Nike Air Max 270', category: 'Footwear', price: 129.99, quantity: 75, sku: 'FOOT-001' },
  { name: 'Adidas Ultraboost 23', category: 'Footwear', price: 179.99, quantity: 50, sku: 'FOOT-002' },
  { name: 'Levi\'s 501 Original Jeans', category: 'Clothing', price: 69.99, quantity: 120, sku: 'CLTH-001' },
  { name: 'North Face Fleece Jacket', category: 'Clothing', price: 149.99, quantity: 40, sku: 'CLTH-002' },
  { name: 'Instant Pot Duo 7-in-1', category: 'Kitchen', price: 89.99, quantity: 25, sku: 'KITCH-001' },
  { name: 'Ninja Air Fryer XL', category: 'Kitchen', price: 119.99, quantity: 18, sku: 'KITCH-002' },
  { name: 'KitchenAid Stand Mixer', category: 'Kitchen', price: 449.99, quantity: 10, sku: 'KITCH-003' },
  { name: 'LEGO Technic Bugatti', category: 'Toys', price: 299.99, quantity: 15, sku: 'TOY-001' },
  { name: 'Monopoly Classic Board Game', category: 'Toys', price: 24.99, quantity: 60, sku: 'TOY-002' },
  { name: 'Yoga Mat Premium', category: 'Sports', price: 39.99, quantity: 85, sku: 'SPORT-001' },
  { name: 'Dumbbell Set 20 lbs', category: 'Sports', price: 54.99, quantity: 35, sku: 'SPORT-002' },
  { name: 'Harry Potter Complete Series', category: 'Books', price: 79.99, quantity: 20, sku: 'BOOK-001' },
  { name: 'The Art of War - Sun Tzu', category: 'Books', price: 12.99, quantity: 90, sku: 'BOOK-002' },
  { name: 'Dyson V15 Vacuum', category: 'Home', price: 699.99, quantity: 8, sku: 'HOME-001' },
  { name: 'Scented Candle Set (3-pack)', category: 'Home', price: 34.99, quantity: 110, sku: 'HOME-002' },
  { name: 'Vitamin C Serum 30ml', category: 'Beauty', price: 29.99, quantity: 65, sku: 'BEAU-001' },
  { name: 'Electric Toothbrush Pro', category: 'Beauty', price: 79.99, quantity: 42, sku: 'BEAU-002' },
];

async function initDb() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();

    db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        price REAL NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        sku TEXT UNIQUE NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `);

    const stmt = db.prepare(
      'INSERT INTO products (name, category, price, quantity, sku) VALUES (?, ?, ?, ?, ?)'
    );
    for (const p of SEED_PRODUCTS) {
      stmt.run([p.name, p.category, p.price, p.quantity, p.sku]);
    }
    stmt.free();

    saveDb();
  }
}

function saveDb() {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

function getDb() {
  return db;
}

module.exports = { initDb, saveDb, getDb };
