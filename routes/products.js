const express = require('express');
const router = express.Router();
const { getDb, saveDb } = require('../database');

const LOW_STOCK_THRESHOLD = 10;

function validateProduct({ name, category, price, quantity, sku }) {
  if (!name || !category || price === undefined || quantity === undefined || !sku) {
    return 'All fields are required: name, category, price, quantity, sku';
  }
  return null;
}

// GET all products (with optional search/category filter)
router.get('/', (req, res) => {
  const db = getDb();
  const { search, category } = req.query;

  let query = 'SELECT * FROM products';
  const params = [];

  const conditions = [];
  if (search) {
    conditions.push("(name LIKE ? OR sku LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category && category !== 'all') {
    conditions.push("category = ?");
    params.push(category);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY name ASC';

  const stmt = db.prepare(query);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();

  res.json(rows);
});

// GET categories
router.get('/categories', (req, res) => {
  const db = getDb();
  const stmt = db.prepare('SELECT DISTINCT category FROM products ORDER BY category ASC');
  const categories = [];
  while (stmt.step()) {
    categories.push(stmt.getAsObject().category);
  }
  stmt.free();
  res.json(categories);
});

// GET single product
router.get('/:id', (req, res) => {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
  stmt.bind([req.params.id]);
  if (stmt.step()) {
    const product = stmt.getAsObject();
    stmt.free();
    res.json(product);
  } else {
    stmt.free();
    res.status(404).json({ error: 'Product not found' });
  }
});

// POST create product
router.post('/', (req, res) => {
  const { name, category, price, quantity, sku } = req.body;
  const validationError = validateProduct({ name, category, price, quantity, sku });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const db = getDb();
  try {
    db.run(
      'INSERT INTO products (name, category, price, quantity, sku) VALUES (?, ?, ?, ?, ?)',
      [name, category, parseFloat(price), parseInt(quantity, 10), sku]
    );
    saveDb();

    const stmt = db.prepare('SELECT * FROM products WHERE sku = ?');
    stmt.bind([sku]);
    stmt.step();
    const product = stmt.getAsObject();
    stmt.free();

    res.status(201).json(product);
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'SKU already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT update product
router.put('/:id', (req, res) => {
  const { name, category, price, quantity, sku } = req.body;
  const { id } = req.params;

  const validationError = validateProduct({ name, category, price, quantity, sku });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const db = getDb();
  try {
    db.run(
      'UPDATE products SET name=?, category=?, price=?, quantity=?, sku=? WHERE id=?',
      [name, category, parseFloat(price), parseInt(quantity, 10), sku, id]
    );
    saveDb();

    const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
      const product = stmt.getAsObject();
      stmt.free();
      res.json(product);
    } else {
      stmt.free();
      res.status(404).json({ error: 'Product not found' });
    }
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'SKU already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PATCH update quantity only
router.patch('/:id/quantity', (req, res) => {
  const { quantity } = req.body;
  const { id } = req.params;
  const parsedQty = parseInt(quantity, 10);

  if (quantity === undefined || isNaN(parsedQty) || parsedQty < 0) {
    return res.status(400).json({ error: 'Valid quantity (non-negative integer) is required' });
  }

  const db = getDb();
  db.run('UPDATE products SET quantity=? WHERE id=?', [parsedQty, id]);
  saveDb();

  const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const product = stmt.getAsObject();
    stmt.free();
    res.json(product);
  } else {
    stmt.free();
    res.status(404).json({ error: 'Product not found' });
  }
});

// DELETE product
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.run('DELETE FROM products WHERE id = ?', [req.params.id]);
  saveDb();
  res.status(204).end();
});

module.exports = router;
