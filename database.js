const fs = require('fs');
const path = require('path');
const DB_FILE = path.join(__dirname, 'warehouse.json');

// Инициализация БД
function initDB() {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify({ products: [], movements: [] }, null, 2));
    }
}

function readDB() {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

module.exports = { initDB, readDB, writeDB };