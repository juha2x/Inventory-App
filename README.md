# Inventory Manager

A modern retail store inventory management web app built with Node.js, Express, and SQLite.

## Features

- 📦 Browse all products in a responsive card grid
- ➕ Add new products with name, SKU, category, price, and quantity
- ✏️ Edit existing products
- 🗑️ Delete products with confirmation dialog
- ± Adjust stock quantity with +/− controls
- 🔍 Search products by name or SKU
- 🏷️ Filter by category
- 📊 Live stats: total products, categories, inventory count, low stock alerts
- 💾 Persistent SQLite database pre-loaded with 20 products

## Quick Start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: SQLite (via sql.js) — file-based, no setup needed
- **Frontend**: Vanilla HTML/CSS/JavaScript
