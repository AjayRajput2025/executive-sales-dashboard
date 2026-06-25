// Mock data generator for Executive Sales Dashboard
const REGIONS = ['North America', 'Europe', 'Asia-Pacific', 'Latin America'];
const CATEGORIES = ['Enterprise Software', 'Cloud Infrastructure', 'Cyber Security', 'AI & Analytics'];
const CHANNELS = ['Direct Sales', 'Partner Referral', 'Online Store'];

const PRODUCT_TEMPLATES = {
    'Enterprise Software': [
        { name: 'SaaS CRM Suite', basePrice: 1500, margin: 80 },
        { name: 'ERP Core License', basePrice: 5000, margin: 75 },
        { name: 'HRM Hub Pro', basePrice: 800, margin: 85 }
    ],
    'Cloud Infrastructure': [
        { name: 'Compute Engine (VM)', basePrice: 200, margin: 60 },
        { name: 'Object Storage Cluster', basePrice: 150, margin: 55 },
        { name: 'Managed Kubernetes Service', basePrice: 600, margin: 65 }
    ],
    'Cyber Security': [
        { name: 'Firewall Premium Support', basePrice: 1200, margin: 70 },
        { name: 'Endpoint Protection Agent', basePrice: 50, margin: 90 },
        { name: 'Zero-Trust Gateway License', basePrice: 2500, margin: 80 }
    ],
    'AI & Analytics': [
        { name: 'Predictive Insights Engine', basePrice: 3000, margin: 70 },
        { name: 'Data Pipeline Orchestrator', basePrice: 1800, margin: 65 },
        { name: 'NLP Text Analytics API', basePrice: 400, margin: 85 }
    ]
};

const CUSTOMERS = [
    'Acre Corp', 'BriteTech Inc.', 'Vertex Global', 'Nexa Systems', 'Quantum Solutions',
    'Nova Health', 'Prime Retail Group', 'Apex Logistics', 'Starlight Media', 'Econ Security',
    'Delta Manufacturing', 'Core Finance Ltd', 'Pinnacle Consulting', 'Sentry Guard', 'Infinity Web'
];

function generateMockData(count = 800) {
    const data = [];
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 12); // Go back 12 months

    for (let i = 0; i < count; i++) {
        // Increment date progressively
        const date = new Date(startDate.getTime());
        // Random days/hours offset
        date.setDate(date.getDate() + Math.floor(Math.random() * 365));
        date.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));

        const region = REGIONS[Math.floor(Math.random() * REGIONS.length)];
        const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
        const templates = PRODUCT_TEMPLATES[category];
        const product = templates[Math.floor(Math.random() * templates.length)];
        
        const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
        const channel = CHANNELS[Math.floor(Math.random() * CHANNELS.length)];

        // Quantity logic based on channel/product
        let qty = 1;
        if (category === 'Cloud Infrastructure' || product.basePrice < 500) {
            qty = Math.floor(Math.random() * 20) + 1;
        } else {
            qty = Math.floor(Math.random() * 5) + 1;
        }

        // Discount details
        let discount = 0;
        if (Math.random() > 0.6) {
            discount = Math.floor(Math.random() * 5) * 5 + 5; // 5%, 10%, 15%, 20%, 25%
        }

        const price = product.basePrice;
        const subtotal = price * qty;
        const discountAmount = subtotal * (discount / 100);
        const revenue = subtotal - discountAmount;
        
        // Slightly random margins per transaction
        const profitMargin = product.margin + (Math.random() * 10 - 5); // +/- 5% variation
        const profit = revenue * (profitMargin / 100);

        data.push({
            id: `TXN-${10000 + i}`,
            date: date.toISOString(),
            customer,
            region,
            category,
            product: product.name,
            channel,
            quantity: qty,
            price: price,
            discount: discount,
            revenue: parseFloat(revenue.toFixed(2)),
            profit: parseFloat(profit.toFixed(2))
        });
    }

    // Sort by date ascending
    return data.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// Export global variables or local storage initialization
window.SalesDataEngine = {
    generateMockData,
    REGIONS,
    CATEGORIES,
    CHANNELS
};
