const dom = {
    totalSales: document.getElementById('total-sales'),
    dataTable: document.getElementById('data-table'),
    status: document.getElementById('status'),
    urlInput: document.getElementById('url-input'),
    fileInput: document.getElementById('file-input'),
    pasteInput: document.getElementById('paste-input'),
    loadBtn: document.getElementById('load-btn'),
    pasteBtn: document.getElementById('paste-btn'),
    resetBtn: document.getElementById('reset-btn')
};

const PROXY_URL = 'https://aipipe.org/proxy/';

const proxied = (u) => u && u.startsWith('http') ? `${PROXY_URL}${encodeURIComponent(u)}` : u;

const CSV_DELIMITERS = {
    ',': true,
    '\t': true
};

const SALES_HEADERS = {
    'sales': true,
    'amount': true,
    'revenue': true,
    'total': true
};

function status(message, level = 'info') {
    dom.status.textContent = message;
    dom.status.className = `alert alert-${level}`;
    console.log(`${level.toUpperCase()}: ${message}`);
}

async function getTextFromUrl(url) {
    if (!url) return null;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(proxied(url), { signal: controller.signal });
        clearTimeout(timeoutId);
        if (!response.ok) {
            status(`Network error: ${response.status} - ${response.statusText}`, 'danger');
            return null;
        }
        const contentType = response.headers.get('content-type') || '';
        let text = await response.text();
        if (text.startsWith('\ufeff')) {
            text = text.slice(1); // Remove BOM
        }
        text = text.replace(/\r\n|\r/g, '\n'); // Normalize line endings
        return text;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            status('Request timed out.', 'warning');
        } else {
            status(`Fetch error: ${error.message}`, 'danger');
        }
        return null;
    }
}

function getTextFromFile(file) {
    return new Promise((resolve) => {
        if (!file) {
            resolve(null);
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            let text = e.target.result;
            if (text.startsWith('\ufeff')) {
                text = text.slice(1); // Remove BOM
            }
            text = text.replace(/\r\n|\r/g, '\n'); // Normalize line endings
            resolve(text);
        };
        reader.onerror = () => {
            status('Error reading file.', 'danger');
            resolve(null);
        };
        reader.readAsText(file);
    });
}

function detectDelimiter(text) {
    if (!text) return ',';
    const lines = text.split('\n');
    if (lines.length <= 1) return ',';
    const counts = { ',': 0, '\t': 0 };
    lines.slice(0, 10).forEach(line => {
        if (line.includes(',')) counts[',']++;
        if (line.includes('\t')) counts['\t']++;
    });
    if (counts['\t'] > counts[',']) return '\t';
    return ',';
}

function parseData(text, sourceHint) {
    if (!text) return null;
    try {
        let delimiter = detectDelimiter(text);
        let rows = text.trim().split('\n').map(line => {
            if (delimiter === ',') {
                return line.split(',').map(cell => cell.trim());
            } else if (delimiter === '\t') {
                return line.split('\t').map(cell => cell.trim());
            } else {
                return [line.trim()]; // Fallback for single-column data
            }
        });

        if (!rows || rows.length === 0) {
            status('No data found.', 'warning');
            return null;
        }

        const headers = rows.shift().map(h => h.toLowerCase());
        const salesColumnIndex = headers.findIndex(h => SALES_HEADERS[h]);

        if (salesColumnIndex === -1) {
            status('Target column (Sales, Amount, Revenue, Total) not found.', 'warning');
            return null;
        }

        let totalSales = 0;
        const data = rows.map(row => {
            const rawValue = row[salesColumnIndex];
            const cleanedValue = String(rawValue).replace(/[^\d.,()-]/g, '').replace(/(\((.*?)\))/g, '-$2').replace(/,/g, '');
            const num = parseFloat(cleanedValue);
            const value = isNaN(num) ? 0 : num;
            totalSales += value;
            return row;
        });

        return { data, headers, totalSales };
    } catch (error) {
        status(`Parsing error: ${error.message}`, 'danger');
        return null;
    }
}

function render(data) {
    if (!data) {
        dom.dataTable.innerHTML = '';
        dom.totalSales.textContent = '0.00';
        return;
    }

    const { data: rows, headers, totalSales } = data;

    dom.dataTable.innerHTML = '';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    headers.forEach(header => {
        const th = document.createElement('th');
        th.textContent = header;
        th.scope = 'col';
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    dom.dataTable.appendChild(thead);

    const tbody = document.createElement('tbody');
    rows.forEach(row => {
        const tr = document.createElement('tr');
        row.forEach(cell => {
            const td = document.createElement('td');
            td.textContent = cell;
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    dom.dataTable.appendChild(tbody);

    dom.totalSales.textContent = totalSales.toFixed(2);
}

async function loadData(source, sourceType) {
    let text = null;
    let sourceHint = '';

    switch (sourceType) {
        case 'url':
            sourceHint = source;
            text = await getTextFromUrl(source);
            break;
        case 'file':
            sourceHint = source.name;
            text = await getTextFromFile(source);
            break;
        case 'paste':
            sourceHint = 'pasted data';
            text = source;
            break;
        default:
            console.error('Unknown source type');
            return;
    }

    if (!text) {
        return;
    }

    const parsedData = parseData(text, sourceHint);
    if (parsedData) {
        render(parsedData);
        localStorage.setItem('lastSource', JSON.stringify({ type: sourceType, value: sourceHint }));
    }
}

function loadSampleData() {
    fetch('./assets/data.csv')
        .then(response => response.text())
        .then(text => {
            const parsedData = parseData(text, 'sample data');
            if (parsedData) {
                render(parsedData);
            }
        })
        .catch(error => {
            status('Failed to load sample data.', 'danger');
        });
}

function initialize() {
    const lastSource = localStorage.getItem('lastSource');
    if (lastSource) {
        try {
            const { type, value } = JSON.parse(lastSource);
            switch (type) {
                case 'url':
                    dom.urlInput.value = value;
                    loadData(value, 'url');
                    break;
                case 'file':
                    // File cannot be reloaded from localStorage directly
                    status('Last loaded file not available. Please re-select.', 'info');
                    break;
                case 'paste':
                    dom.pasteInput.value = value;
                    loadData(value, 'paste');
                    break;
            }
        } catch (e) {
            console.error('Error loading last source from localStorage:', e);
            localStorage.removeItem('lastSource');
        }
    }
    loadSampleData();
}

dom.loadBtn.addEventListener('click', () => {
    loadData(dom.urlInput.value, 'url');
});

dom.fileInput.addEventListener('change', () => {
    loadData(dom.fileInput.files[0], 'file');
});

dom.pasteBtn.addEventListener('click', () => {
    loadData(dom.pasteInput.value, 'paste');
});

dom.resetBtn.addEventListener('click', () => {
    localStorage.removeItem('lastSource');
    dom.urlInput.value = '';
    dom.pasteInput.value = '';
    loadSampleData();
});

initialize();