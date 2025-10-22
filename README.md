# Data Viewer

## Task

Create a browser-based static site for viewing and parsing CSV, TSV, and JSON data from various sources (URL, file upload, and paste).

## Brief

Develop a web application that allows users to load and visualize tabular data. The application should support loading data from URLs, local files, and pasted text. It should parse CSV, TSV, and JSON data, identify a target numeric column (e.g., 'Sales'), calculate the sum of that column, and display the data in an HTML table.

## Usage

1.  **URL Parameter:**
    *   Open the page with a `?url=<URL>` query parameter, where `<URL>` is the URL of a CSV, TSV, or JSON file.  For cross-origin requests, use the proxy: `?url=https://aipipe.org/proxy/<ENCODED_URL>`
    *   Example: `index.html?url=https://example.com/data.csv`
2.  **File Input:**
    *   Click the "Choose File" button and select a local CSV, TSV, or JSON file.
3.  **Paste Data:**
    *   Paste CSV, TSV, or JSON data into the text area and click "Load Pasted Data".

## How it works

1.  **Inputs:**
    *   The application provides input fields for a URL, file upload, and pasting data.
2.  **Proxy:**
    *   For cross-origin requests, the application uses a proxy (`https://aipipe.org/proxy/`) to fetch data from external URLs.
3.  **Parsing:**
    *   The application parses CSV, TSV, and JSON data.
    *   CSV/TSV parsing handles quoted fields, embedded commas, and delimiter detection.
    *   JSON parsing is not explicitly implemented, but the application attempts to parse JSON data.
    *   The application identifies the target numeric column (e.g., 'Sales', 'Amount', 'Revenue', 'Total') by case-insensitive header matching.
    *   Numeric parsing removes currency symbols, thousands separators, and handles parentheses for negative numbers.

## IDs used

*   `#total-sales`: Displays the total sales amount.
*   `#data-table`: Displays the data in a table.
*   `#status`: Displays status messages (loading, success, error).
*   `#url-input`: Input field for entering a URL.
*   `#file-input`: Input field for uploading a file.
*   `#paste-input`: Textarea for pasting data.
*   `#load-btn`: Button to load data from a URL.
*   `#paste-btn`: Button to load data from the pasted text.
*   `#reset-btn`: Button to reset to the sample data.

## Known limitations

*   JSON parsing is basic and may not handle complex JSON structures.
*   Error handling for various data formats and sources could be improved.
*   No support for large files (consider chunking or streaming for performance).

## License

MIT