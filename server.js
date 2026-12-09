const express = require('express');
const app = express();
const port = 3000;

// Простая "база данных" в памяти (для теста)
let products = [
    { id: 1, name: 'Ноутбук', article: 'NB-001', unit: 'шт', quantity: 10, min_stock: 3 },
    { id: 2, name: 'Монитор', article: 'MN-002', unit: 'шт', quantity: 2, min_stock: 5 }
];

app.use(express.json());

// Главная страница (весь HTML прямо здесь)
app.get('/', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Складской учёт</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                table { border-collapse: collapse; width: 100%; margin-top: 20px; }
                th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
                .low-stock { background-color: #ffcccc; }
                input, button { padding: 8px; margin: 5px; }
            </style>
        </head>
        <body>
            <h1>Складской учёт</h1>
            
            <h2>Добавить товар</h2>
            <input type="text" id="name" placeholder="Название">
            <input type="text" id="article" placeholder="Артикул">
            <input type="text" id="unit" placeholder="Ед. изм.">
            <input type="number" id="min_stock" placeholder="Мин. запас">
            <button onclick="addProduct()">Добавить</button>

            <h2>Товары на складе</h2>
            <table id="productsTable">
                <thead><tr><th>Название</th><th>Артикул</th><th>Остаток</th><th>Мин. запас</th><th>Действия</th></tr></thead>
                <tbody></tbody>
            </table>

            <h2>Товары ниже минимального запаса</h2>
            <ul id="lowStockList"></ul>

            <script>
                async function loadProducts() {
                    const res = await fetch('/api/products');
                    const products = await res.json();
                    const tbody = document.querySelector('#productsTable tbody');
                    tbody.innerHTML = '';
                    products.forEach(p => {
                        const row = document.createElement('tr');
                        if (p.quantity <= p.min_stock) row.classList.add('low-stock');
                        row.innerHTML = \`
                            <td>\${p.name}</td>
                            <td>\${p.article}</td>
                            <td>\${p.quantity}</td>
                            <td>\${p.min_stock}</td>
                            <td>
                                <button onclick="income(\${p.id})">Приход</button>
                                <button onclick="outcome(\${p.id})">Расход</button>
                            </td>
                        \`;
                        tbody.appendChild(row);
                    });
                    loadLowStock();
                }

                async function addProduct() {
                    const name = document.getElementById('name').value;
                    const article = document.getElementById('article').value;
                    const unit = document.getElementById('unit').value;
                    const min_stock = document.getElementById('min_stock').value;
                    await fetch('/api/products', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, article, unit, min_stock })
                    });
                    loadProducts();
                }

                async function income(id) {
                    const quantity = prompt('Количество для прихода:');
                    if (!quantity) return;
                    await fetch('/api/income', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ productId: id, quantity })
                    });
                    loadProducts();
                }

                async function outcome(id) {
                    const quantity = prompt('Количество для расхода:');
                    if (!quantity) return;
                    const res = await fetch('/api/outcome', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ productId: id, quantity })
                    });
                    if (!res.ok) {
                        const err = await res.json();
                        alert(err.error);
                    }
                    loadProducts();
                }

                async function loadLowStock() {
                    const res = await fetch('/api/low-stock');
                    const lowStock = await res.json();
                    const ul = document.getElementById('lowStockList');
                    ul.innerHTML = '';
                    lowStock.forEach(p => {
                        const li = document.createElement('li');
                        li.textContent = \`\${p.name} (остаток: \${p.quantity}, мин: \${p.min_stock})\`;
                        ul.appendChild(li);
                    });
                }

                loadProducts();
            </script>
        </body>
        </html>
    `);
});

// API: получить все товары
app.get('/api/products', (req, res) => {
    res.json(products);
});

// API: добавить товар
app.post('/api/products', (req, res) => {
    const { name, article, unit, min_stock } = req.body;
    const newProduct = {
        id: Date.now(),
        name,
        article,
        unit,
        quantity: 0,
        min_stock: parseInt(min_stock) || 0
    };
    products.push(newProduct);
    res.json({ success: true, product: newProduct });
});

// API: приход
app.post('/api/income', (req, res) => {
    const { productId, quantity } = req.body;
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) return res.status(404).json({ error: 'Товар не найден' });
    product.quantity += parseInt(quantity);
    res.json({ success: true });
});

// API: расход
app.post('/api/outcome', (req, res) => {
    const { productId, quantity } = req.body;
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) return res.status(404).json({ error: 'Товар не найден' });
    if (product.quantity < parseInt(quantity)) {
        return res.status(400).json({ error: 'Недостаточно товара' });
    }
    product.quantity -= parseInt(quantity);
    res.json({ success: true });
});

// API: товары ниже минимального запаса
app.get('/api/low-stock', (req, res) => {
    const lowStock = products.filter(p => p.quantity <= p.min_stock);
    res.json(lowStock);
});

// Запуск сервера
app.listen(port, () => {
    console.log("Сервер запущен: http://localhost:" + port);
});