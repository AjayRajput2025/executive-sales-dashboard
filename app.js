document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // State Management
    // -------------------------------------------------------------
    let allTransactions = [];
    let filteredTransactions = [];
    let activeSortField = 'id';
    let activeSortAsc = true;
    let currentPage = 1;
    const itemsPerPage = 8;

    // Charts instances
    let trendChart = null;
    let categoryChart = null;
    let regionChart = null;

    // -------------------------------------------------------------
    // DOM Elements
    // -------------------------------------------------------------
    // Filters
    const filterDateFrom = document.getElementById('filter-date-from');
    const filterDateTo = document.getElementById('filter-date-to');
    const filterRegion = document.getElementById('filter-region');
    const filterCategory = document.getElementById('filter-category');
    const filterChannel = document.getElementById('filter-channel');

    // KPIs
    const kpiRevenueVal = document.getElementById('kpi-revenue-val');
    const kpiRevenueTrend = document.getElementById('kpi-revenue-trend');
    const kpiProfitVal = document.getElementById('kpi-profit-val');
    const kpiProfitTrend = document.getElementById('kpi-profit-trend');
    const kpiOrdersVal = document.getElementById('kpi-orders-val');
    const kpiOrdersTrend = document.getElementById('kpi-orders-trend');
    const kpiAovVal = document.getElementById('kpi-aov-val');
    const kpiAovTrend = document.getElementById('kpi-aov-trend');

    // Table & Pagination
    const searchBox = document.getElementById('search-box');
    const tableBody = document.getElementById('transactions-table-body');
    const paginationStatus = document.getElementById('pagination-status');
    const btnPrevPage = document.getElementById('btn-prev-page');
    const btnNextPage = document.getElementById('btn-next-page');

    // Headers / Sort Buttons
    const headers = {
        id: document.getElementById('th-id'),
        date: document.getElementById('th-date'),
        customer: document.getElementById('th-customer'),
        region: document.getElementById('th-region'),
        category: document.getElementById('th-category'),
        product: document.getElementById('th-product'),
        channel: document.getElementById('th-channel'),
        quantity: document.getElementById('th-qty'),
        revenue: document.getElementById('th-rev')
    };

    // Actions
    const btnExport = document.getElementById('btn-export');
    const btnNewTxn = document.getElementById('btn-new-txn');

    // Modal
    const modal = document.getElementById('new-txn-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const newTxnForm = document.getElementById('new-txn-form');

    // Form inputs
    const formCustomer = document.getElementById('form-customer');
    const formRegion = document.getElementById('form-region');
    const formCategory = document.getElementById('form-category');
    const formProduct = document.getElementById('form-product');
    const formPrice = document.getElementById('form-price');
    const formQty = document.getElementById('form-qty');
    const formDiscount = document.getElementById('form-discount');
    const formChannel = document.getElementById('form-channel');

    // Insights Container
    const insightsContainer = document.getElementById('insights-container');

    // -------------------------------------------------------------
    // Initialize Dashboard
    // -------------------------------------------------------------
    function init() {
        // Setup dates (past 12 months)
        const end = new Date();
        const start = new Date();
        start.setMonth(start.getMonth() - 12);
        
        filterDateFrom.value = start.toISOString().split('T')[0];
        filterDateTo.value = end.toISOString().split('T')[0];

        // Generate transactions
        allTransactions = SalesDataEngine.generateMockData(1000);

        // Populate dropdown selectors dynamically
        populateSelectOptions(filterRegion, SalesDataEngine.REGIONS);
        populateSelectOptions(filterCategory, SalesDataEngine.CATEGORIES);

        // Populate form selectors
        populateSelectOptions(formRegion, SalesDataEngine.REGIONS, false);
        populateSelectOptions(formCategory, SalesDataEngine.CATEGORIES, false);
        populateSelectOptions(formChannel, SalesDataEngine.CHANNELS, false);

        // Wire Event Listeners
        setupEventListeners();

        // Perform Initial Filter & Render
        updateDashboard();
    }

    function populateSelectOptions(selectElement, array, includeAllOption = true) {
        if (includeAllOption) {
            // Keep original first option (e.g. 'All')
            selectElement.innerHTML = `<option value="All">All ${selectElement.id.replace('filter-', '')}</option>`;
        } else {
            selectElement.innerHTML = '';
        }
        array.forEach(item => {
            const opt = document.createElement('option');
            opt.value = item;
            opt.innerText = item;
            selectElement.appendChild(opt);
        });
    }

    // -------------------------------------------------------------
    // Core Filter & Update Logic
    // -------------------------------------------------------------
    function updateDashboard() {
        // 1. Filter dataset
        const fromDateStr = filterDateFrom.value;
        const toDateStr = filterDateTo.value;
        const selectedRegion = filterRegion.value;
        const selectedCategory = filterCategory.value;
        const selectedChannel = filterChannel.value;
        const searchTerm = searchBox.value.toLowerCase();

        filteredTransactions = allTransactions.filter(txn => {
            // Date Filter
            const txnDate = txn.date.split('T')[0];
            if (fromDateStr && txnDate < fromDateStr) return false;
            if (toDateStr && txnDate > toDateStr) return false;

            // Region Filter
            if (selectedRegion !== 'All' && txn.region !== selectedRegion) return false;

            // Category Filter
            if (selectedCategory !== 'All' && txn.category !== selectedCategory) return false;

            // Channel Filter
            if (selectedChannel !== 'All' && txn.channel !== selectedChannel) return false;

            // Search Term
            if (searchTerm) {
                const searchMatch = 
                    txn.customer.toLowerCase().includes(searchTerm) ||
                    txn.product.toLowerCase().includes(searchTerm) ||
                    txn.id.toLowerCase().includes(searchTerm);
                if (!searchMatch) return false;
            }

            return true;
        });

        // Reset page if bounds exceeded
        const maxPage = Math.ceil(filteredTransactions.length / itemsPerPage) || 1;
        if (currentPage > maxPage) currentPage = maxPage;

        // 2. Calculations (KPIs)
        calculateKPIs();

        // 3. Render Widgets
        renderCharts();
        renderInsights();
        renderTable();
    }

    // -------------------------------------------------------------
    // KPI Calculation Engine
    // -------------------------------------------------------------
    function calculateKPIs() {
        const totalRevenue = filteredTransactions.reduce((acc, curr) => acc + curr.revenue, 0);
        const totalProfit = filteredTransactions.reduce((acc, curr) => acc + curr.profit, 0);
        const totalOrders = filteredTransactions.length;
        const totalQty = filteredTransactions.reduce((acc, curr) => acc + curr.quantity, 0);
        const totalDiscount = filteredTransactions.reduce((acc, curr) => acc + curr.discount, 0);

        const aov = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;
        const avgQty = totalOrders > 0 ? (totalQty / totalOrders) : 0.0;
        const avgDiscount = totalOrders > 0 ? (totalDiscount / totalOrders) : 0.0;
        const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0.0;

        // Format KPI cards
        kpiRevenueVal.innerText = formatCurrency(totalRevenue);
        kpiProfitVal.innerText = formatCurrency(totalProfit);
        kpiOrdersVal.innerText = totalOrders.toLocaleString();
        kpiAovVal.innerText = formatCurrency(aov);

        kpiProfitTrend.innerText = `${profitMargin.toFixed(1)}% gross margin`;
        kpiOrdersTrend.innerText = `Avg Qty: ${avgQty.toFixed(1)} items`;
        kpiAovTrend.innerText = `Discount Avg: ${avgDiscount.toFixed(1)}%`;

        // Calculate MoM Revenue Trend
        calculateMoMTrend(totalRevenue);
    }

    function calculateMoMTrend(currentRevenue) {
        // Compare revenue of last month in selection vs second to last month
        if (filteredTransactions.length === 0) {
            kpiRevenueTrend.innerHTML = '<span>No sales data</span>';
            kpiRevenueTrend.className = 'kpi-trend neutral';
            return;
        }

        // Get latest transaction date
        const latestTxn = filteredTransactions[filteredTransactions.length - 1];
        const latestDate = new Date(latestTxn.date);
        
        const currentMonth = latestDate.getMonth();
        const currentYear = latestDate.getFullYear();

        const lastMonthRev = filteredTransactions
            .filter(t => {
                const d = new Date(t.date);
                return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
            })
            .reduce((acc, curr) => acc + curr.revenue, 0);

        // Previous Month
        const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

        const prevMonthRev = filteredTransactions
            .filter(t => {
                const d = new Date(t.date);
                return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
            })
            .reduce((acc, curr) => acc + curr.revenue, 0);

        if (prevMonthRev > 0) {
            const momPercent = ((lastMonthRev - prevMonthRev) / prevMonthRev) * 100;
            if (momPercent >= 0) {
                kpiRevenueTrend.innerHTML = `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                    <span>+${momPercent.toFixed(1)}% MoM</span>
                `;
                kpiRevenueTrend.className = 'kpi-trend trend-up';
            } else {
                kpiRevenueTrend.innerHTML = `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>
                    <span>${momPercent.toFixed(1)}% MoM</span>
                `;
                kpiRevenueTrend.className = 'kpi-trend trend-down';
            }
        } else {
            kpiRevenueTrend.innerHTML = '<span>New market baseline</span>';
            kpiRevenueTrend.className = 'kpi-trend trend-up';
        }
    }

    // -------------------------------------------------------------
    // Visual Charts Engine (Chart.js Wrapper)
    // -------------------------------------------------------------
    function renderCharts() {
        // Group values by date (YYYY-MM)
        const monthlyData = {};
        const categoryData = {};
        const regionData = {};

        filteredTransactions.forEach(t => {
            const date = new Date(t.date);
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            monthlyData[key] = monthlyData[key] || { rev: 0, prof: 0 };
            monthlyData[key].rev += t.revenue;
            monthlyData[key].prof += t.profit;

            categoryData[t.category] = (categoryData[t.category] || 0) + t.revenue;
            regionData[t.region] = (regionData[t.region] || 0) + t.revenue;
        });

        // 1. Trend Chart (Revenue & Net Profit)
        const sortedMonths = Object.keys(monthlyData).sort();
        const trendLabels = sortedMonths.map(m => {
            const [y, mm] = m.split('-');
            const dateObj = new Date(y, parseInt(mm) - 1, 1);
            return dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
        });
        const revenueSeries = sortedMonths.map(m => parseFloat(monthlyData[m].rev.toFixed(2)));
        const profitSeries = sortedMonths.map(m => parseFloat(monthlyData[m].prof.toFixed(2)));

        if (trendChart) trendChart.destroy();
        trendChart = new Chart(document.getElementById('trendChart'), {
            type: 'bar',
            data: {
                labels: trendLabels,
                datasets: [
                    {
                        label: 'Gross Revenue ($)',
                        data: revenueSeries,
                        backgroundColor: 'rgba(139, 92, 246, 0.45)',
                        borderColor: '#8b5cf6',
                        borderWidth: 1.5,
                        borderRadius: 4,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Net Profit ($)',
                        data: profitSeries,
                        type: 'line',
                        borderColor: '#06b6d4',
                        backgroundColor: 'transparent',
                        borderWidth: 3,
                        pointBackgroundColor: '#06b6d4',
                        pointHoverRadius: 6,
                        yAxisID: 'y'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans', size: 11 } }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    }
                }
            }
        });

        // 2. Category Pie / Doughnut Chart
        const catLabels = Object.keys(categoryData);
        const catValues = catLabels.map(c => parseFloat(categoryData[c].toFixed(2)));

        if (categoryChart) categoryChart.destroy();
        categoryChart = new Chart(document.getElementById('categoryChart'), {
            type: 'doughnut',
            data: {
                labels: catLabels,
                datasets: [{
                    data: catValues,
                    backgroundColor: [
                        'rgba(139, 92, 246, 0.85)',
                        'rgba(6, 182, 212, 0.85)',
                        'rgba(244, 63, 94, 0.85)',
                        'rgba(16, 185, 129, 0.85)'
                    ],
                    borderColor: '#111827',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans', size: 11 } }
                    }
                }
            }
        });

        // 3. Region Horizontal Bar Chart
        const regLabels = Object.keys(regionData);
        const regValues = regLabels.map(r => parseFloat(regionData[r].toFixed(2)));

        if (regionChart) regionChart.destroy();
        regionChart = new Chart(document.getElementById('regionChart'), {
            type: 'bar',
            data: {
                labels: regLabels,
                datasets: [{
                    label: 'Revenue ($)',
                    data: regValues,
                    backgroundColor: 'rgba(16, 185, 129, 0.65)',
                    borderColor: '#10b981',
                    borderWidth: 1.5,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { color: '#9ca3af', font: { size: 10 } }
                    }
                }
            }
        });
    }

    // -------------------------------------------------------------
    // Analytical Insights Panel Generator
    // -------------------------------------------------------------
    function renderInsights() {
        insightsContainer.innerHTML = '';
        if (filteredTransactions.length === 0) {
            insightsContainer.innerHTML = `<div class="insight-item neutral">No transaction records matching selection. Try adjusting filters to gather insight metadata.</div>`;
            return;
        }

        const insights = [];

        // 1. Calculate top product category
        const categories = {};
        const regions = {};
        let totalRevenue = 0;
        let totalProfit = 0;
        
        filteredTransactions.forEach(t => {
            categories[t.category] = (categories[t.category] || 0) + t.revenue;
            regions[t.region] = (regions[t.region] || 0) + t.revenue;
            totalRevenue += t.revenue;
            totalProfit += t.profit;
        });

        const topCat = Object.keys(categories).reduce((a, b) => categories[a] > categories[b] ? a : b);
        const topCatShare = (categories[topCat] / totalRevenue) * 100;
        insights.push({
            type: 'positive',
            text: `<strong>${topCat}</strong> is currently leading business growth, contributing <strong>${topCatShare.toFixed(1)}%</strong> of total recorded sales value.`
        });

        // 2. Margins
        const avgMargin = (totalProfit / totalRevenue) * 100;
        if (avgMargin > 75) {
            insights.push({
                type: 'positive',
                text: `Excellent portfolio profit performance. Overall sales report yields a gross margin of <strong>${avgMargin.toFixed(1)}%</strong>, indicative of low unit discounting policies.`
            });
        } else if (avgMargin < 65) {
            insights.push({
                type: 'negative',
                text: `Margin contraction observed (<strong>${avgMargin.toFixed(1)}%</strong>). Review high discount programs or rising infrastructure vendor costs.`
            });
        } else {
            insights.push({
                type: 'neutral',
                text: `Operational profit margin remains highly stable at <strong>${avgMargin.toFixed(1)}%</strong> within targets.`
            });
        }

        // 3. Top region analysis
        const topRegion = Object.keys(regions).reduce((a, b) => regions[a] > regions[b] ? a : b);
        const topRegRev = regions[topRegion];
        insights.push({
            type: 'neutral',
            text: `Territory performance indicates <strong>${topRegion}</strong> leads total geographic sales distribution, booking <strong>${formatCurrency(topRegRev)}</strong> in contract bookings.`
        });

        // Append to UI
        insights.forEach(ins => {
            const div = document.createElement('div');
            div.className = `insight-item ${ins.type}`;
            div.innerHTML = ins.text;
            insightsContainer.appendChild(div);
        });
    }

    // -------------------------------------------------------------
    // Data Table Rendering & Interactive Sorting
    // -------------------------------------------------------------
    function renderTable() {
        // Sort first
        const sorted = [...filteredTransactions].sort((a, b) => {
            let valA = a[activeSortField];
            let valB = b[activeSortField];

            // Date parsing
            if (activeSortField === 'date') {
                valA = new Date(valA);
                valB = new Date(valB);
            }

            if (valA < valB) return activeSortAsc ? -1 : 1;
            if (valA > valB) return activeSortAsc ? 1 : -1;
            return 0;
        });

        // Pagination boundaries
        const total = sorted.length;
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, total);

        const paginatedData = sorted.slice(startIndex, endIndex);

        tableBody.innerHTML = '';

        if (paginatedData.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="9" style="text-align: center; color: var(--text-secondary);">No transactions found matching active search criteria.</td></tr>`;
            paginationStatus.innerText = 'Showing 0 of 0 entries';
            btnPrevPage.disabled = true;
            btnNextPage.disabled = true;
            return;
        }

        paginatedData.forEach(txn => {
            const tr = document.createElement('tr');
            
            // Format dates simply
            const d = new Date(txn.date);
            const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

            tr.innerHTML = `
                <td style="font-weight: 600;">${txn.id}</td>
                <td>${dateStr}</td>
                <td>${txn.customer}</td>
                <td><span class="badge badge-region">${txn.region}</span></td>
                <td><span class="badge badge-category">${txn.category}</span></td>
                <td>${txn.product}</td>
                <td>${txn.channel}</td>
                <td style="text-align: right;">${txn.quantity}</td>
                <td style="text-align: right; font-weight: 600; color: #fff;">${formatCurrency(txn.revenue)}</td>
            `;
            tableBody.appendChild(tr);
        });

        paginationStatus.innerText = `Showing ${startIndex + 1}-${endIndex} of ${total} entries`;

        btnPrevPage.disabled = currentPage === 1;
        btnNextPage.disabled = endIndex >= total;
    }

    // -------------------------------------------------------------
    // Helper Methods & Actions
    // -------------------------------------------------------------
    function formatCurrency(num) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(num);
    }

    function setupEventListeners() {
        // Filter event listeners
        filterDateFrom.addEventListener('change', () => { currentPage = 1; updateDashboard(); });
        filterDateTo.addEventListener('change', () => { currentPage = 1; updateDashboard(); });
        filterRegion.addEventListener('change', () => { currentPage = 1; updateDashboard(); });
        filterCategory.addEventListener('change', () => { currentPage = 1; updateDashboard(); });
        filterChannel.addEventListener('change', () => { currentPage = 1; updateDashboard(); });

        // Search box input listener
        searchBox.addEventListener('input', () => {
            currentPage = 1;
            updateDashboard();
        });

        // Pagination buttons
        btnPrevPage.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderTable();
            }
        });
        btnNextPage.addEventListener('click', () => {
            currentPage++;
            renderTable();
        });

        // Table Header Click Sorts
        Object.keys(headers).forEach(key => {
            const th = headers[key];
            if (!th) return;
            th.addEventListener('click', () => {
                // Clear old labels
                Object.keys(headers).forEach(k => {
                    if (headers[k]) {
                        // strip arrow from text
                        headers[k].innerText = headers[k].innerText.replace(' ▲', '').replace(' ▼', '');
                    }
                });

                if (activeSortField === key) {
                    activeSortAsc = !activeSortAsc;
                } else {
                    activeSortField = key;
                    activeSortAsc = true;
                }

                th.innerText += activeSortAsc ? ' ▲' : ' ▼';
                renderTable();
            });
        });

        // Export Report as CSV
        btnExport.addEventListener('click', () => {
            if (filteredTransactions.length === 0) {
                alert('No records available to export.');
                return;
            }

            const csvHeaders = ['Transaction ID', 'Date', 'Customer', 'Region', 'Category', 'Product', 'Channel', 'Quantity', 'Price', 'Discount %', 'Revenue', 'Profit'];
            const csvRows = [csvHeaders.join(',')];

            filteredTransactions.forEach(t => {
                const values = [
                    t.id,
                    t.date,
                    `"${t.customer}"`,
                    `"${t.region}"`,
                    `"${t.category}"`,
                    `"${t.product}"`,
                    `"${t.channel}"`,
                    t.quantity,
                    t.price,
                    t.discount,
                    t.revenue,
                    t.profit
                ];
                csvRows.push(values.join(','));
            });

            const csvString = csvRows.join('\n');
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `executive_sales_report_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });

        // Modal triggers
        btnNewTxn.addEventListener('click', () => {
            newTxnForm.reset();
            modal.classList.add('active');
        });

        const closeModal = () => modal.classList.remove('active');
        modalCloseBtn.addEventListener('click', closeModal);
        modalCancelBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        // Save Transaction
        newTxnForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const price = parseFloat(formPrice.value);
            const qty = parseInt(formQty.value);
            const discount = parseFloat(formDiscount.value || 0);

            const subtotal = price * qty;
            const discountAmt = subtotal * (discount / 100);
            const revenue = subtotal - discountAmt;

            // Base margin depending on category selection
            let baseMargin = 70;
            if (formCategory.value === 'Enterprise Software') baseMargin = 80;
            if (formCategory.value === 'Cloud Infrastructure') baseMargin = 60;
            if (formCategory.value === 'Cyber Security') baseMargin = 75;

            const profit = revenue * (baseMargin / 100);

            const newTxn = {
                id: `TXN-${20000 + allTransactions.length}`,
                date: new Date().toISOString(),
                customer: formCustomer.value,
                region: formRegion.value,
                category: formCategory.value,
                product: formProduct.value,
                channel: formChannel.value,
                quantity: qty,
                price: price,
                discount: discount,
                revenue: parseFloat(revenue.toFixed(2)),
                profit: parseFloat(profit.toFixed(2))
            };

            // Add to head
            allTransactions.push(newTxn);
            
            // Re-run filter and UI update
            updateDashboard();

            // Success feedback and close
            closeModal();
        });
    }

    // Run Initialization
    init();
});
