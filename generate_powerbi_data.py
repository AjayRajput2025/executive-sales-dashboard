"""
Executive Sales Dashboard - Power BI Star Schema Data Generator
================================================================
Generates 4 normalized CSV files ready to be loaded into Power BI Desktop:
  - fact_sales.csv         (Fact Table)
  - dim_customers.csv      (Customer Dimension)
  - dim_products.csv       (Product Dimension)
  - dim_calendar.csv       (Calendar / Date Dimension)

Usage:
    python generate_powerbi_data.py

Output files will be written to the ./powerbi_data/ subdirectory.
"""

import csv
import os
import random
import math
from datetime import datetime, timedelta

# ─────────────────────────────────────────────
# Configuration
# ─────────────────────────────────────────────
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "powerbi_data")
NUM_TRANSACTIONS = 1000
START_DATE = datetime(2024, 1, 1)
END_DATE   = datetime(2025, 6, 25)
random.seed(42)   # Reproducible outputs

# ─────────────────────────────────────────────
# Reference Data
# ─────────────────────────────────────────────
REGIONS = ["North America", "Europe", "Asia-Pacific", "Latin America"]

PRODUCTS = [
    # (ProductID, Name, Category, UnitPrice, MarginPct)
    ("PRD-001", "SaaS CRM Suite",               "Enterprise Software",    1500, 80),
    ("PRD-002", "ERP Core License",              "Enterprise Software",    5000, 75),
    ("PRD-003", "HRM Hub Pro",                   "Enterprise Software",     800, 85),
    ("PRD-004", "Compute Engine (VM)",            "Cloud Infrastructure",   200, 60),
    ("PRD-005", "Object Storage Cluster",         "Cloud Infrastructure",   150, 55),
    ("PRD-006", "Managed Kubernetes Service",     "Cloud Infrastructure",   600, 65),
    ("PRD-007", "Firewall Premium Support",       "Cyber Security",        1200, 70),
    ("PRD-008", "Endpoint Protection Agent",      "Cyber Security",          50, 90),
    ("PRD-009", "Zero-Trust Gateway License",     "Cyber Security",        2500, 80),
    ("PRD-010", "Predictive Insights Engine",     "AI & Analytics",        3000, 70),
    ("PRD-011", "Data Pipeline Orchestrator",     "AI & Analytics",        1800, 65),
    ("PRD-012", "NLP Text Analytics API",         "AI & Analytics",         400, 85),
]

CUSTOMERS = [
    ("CUS-001", "Acre Corp",         "Enterprise"),
    ("CUS-002", "BriteTech Inc.",    "Mid-Market"),
    ("CUS-003", "Vertex Global",     "Enterprise"),
    ("CUS-004", "Nexa Systems",      "SMB"),
    ("CUS-005", "Quantum Solutions", "Enterprise"),
    ("CUS-006", "Nova Health",       "Mid-Market"),
    ("CUS-007", "Prime Retail Group","Enterprise"),
    ("CUS-008", "Apex Logistics",    "Mid-Market"),
    ("CUS-009", "Starlight Media",   "SMB"),
    ("CUS-010", "Econ Security",     "Enterprise"),
    ("CUS-011", "Delta Manufacturing","Mid-Market"),
    ("CUS-012", "Core Finance Ltd",  "Enterprise"),
    ("CUS-013", "Pinnacle Consulting","SMB"),
    ("CUS-014", "Sentry Guard",      "Mid-Market"),
    ("CUS-015", "Infinity Web",      "SMB"),
]

CHANNELS = ["Direct Sales", "Partner Referral", "Online Store"]

# ─────────────────────────────────────────────
# Generate Calendar Dimension
# ─────────────────────────────────────────────
def generate_dim_calendar(start, end):
    rows = []
    current = start
    while current <= end:
        quarter = math.ceil(current.month / 3)
        rows.append({
            "DateKey":    current.strftime("%Y%m%d"),
            "Date":       current.strftime("%Y-%m-%d"),
            "Year":       current.year,
            "Quarter":    f"Q{quarter}",
            "QuarterNum": quarter,
            "Month":      current.month,
            "MonthName":  current.strftime("%B"),
            "MonthShort": current.strftime("%b"),
            "WeekNum":    current.isocalendar()[1],
            "DayOfWeek":  current.strftime("%A"),
            "IsWeekend":  1 if current.weekday() >= 5 else 0,
            "FiscalYear": current.year if current.month >= 4 else current.year - 1,
        })
        current += timedelta(days=1)
    return rows


# ─────────────────────────────────────────────
# Generate Fact Sales Table
# ─────────────────────────────────────────────
def generate_fact_sales(num_records):
    rows = []
    date_range_days = (END_DATE - START_DATE).days

    for i in range(num_records):
        txn_date = START_DATE + timedelta(days=random.randint(0, date_range_days))
        date_key = txn_date.strftime("%Y%m%d")

        customer = random.choice(CUSTOMERS)
        product  = random.choice(PRODUCTS)
        region   = random.choice(REGIONS)
        channel  = random.choice(CHANNELS)

        product_id, prod_name, category, unit_price, margin_pct = product
        cust_id = customer[0]

        # Quantity logic
        if unit_price < 500:
            qty = random.randint(1, 20)
        else:
            qty = random.randint(1, 5)

        # Discount
        discount_pct = random.choice([0, 0, 0, 5, 10, 15, 20, 25])

        gross_amount   = unit_price * qty
        discount_amt   = round(gross_amount * discount_pct / 100, 2)
        net_revenue    = round(gross_amount - discount_amt, 2)

        # Margin jitter ±5%
        actual_margin  = margin_pct + random.uniform(-5, 5)
        net_profit     = round(net_revenue * actual_margin / 100, 2)

        rows.append({
            "TransactionID": f"TXN-{10000 + i}",
            "DateKey":       date_key,
            "CustomerID":    cust_id,
            "ProductID":     product_id,
            "Region":        region,
            "Channel":       channel,
            "Quantity":      qty,
            "UnitPrice":     unit_price,
            "DiscountPct":   discount_pct,
            "DiscountAmt":   discount_amt,
            "GrossRevenue":  gross_amount,
            "NetRevenue":    net_revenue,
            "NetProfit":     net_profit,
        })

    # Sort by date ascending
    rows.sort(key=lambda r: r["DateKey"])
    return rows


# ─────────────────────────────────────────────
# Write CSV Helper
# ─────────────────────────────────────────────
def write_csv(filepath, rows, fieldnames):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    print(f"  [OK] Written {len(rows):,} rows -> {filepath}")


# ─────────────────────────────────────────────
# Main Entry Point
# ─────────────────────────────────────────────
def main():
    print("\n=======================================================")
    print("  Executive Sales Dashboard - Power BI Data Generator")
    print("=======================================================\n")

    # 1. dim_customers.csv
    print("-> Generating dim_customers.csv ...")
    cust_rows = [
        {
            "CustomerID":  c[0],
            "CustomerName": c[1],
            "Segment":     c[2],
        }
        for c in CUSTOMERS
    ]
    write_csv(
        os.path.join(OUTPUT_DIR, "dim_customers.csv"),
        cust_rows,
        ["CustomerID", "CustomerName", "Segment"]
    )

    # 2. dim_products.csv
    print("-> Generating dim_products.csv ...")
    prod_rows = [
        {
            "ProductID":   p[0],
            "ProductName": p[1],
            "Category":    p[2],
            "UnitPrice":   p[3],
            "MarginPct":   p[4],
        }
        for p in PRODUCTS
    ]
    write_csv(
        os.path.join(OUTPUT_DIR, "dim_products.csv"),
        prod_rows,
        ["ProductID", "ProductName", "Category", "UnitPrice", "MarginPct"]
    )

    # 3. dim_calendar.csv
    print("-> Generating dim_calendar.csv ...")
    cal_rows = generate_dim_calendar(START_DATE, END_DATE)
    write_csv(
        os.path.join(OUTPUT_DIR, "dim_calendar.csv"),
        cal_rows,
        ["DateKey", "Date", "Year", "Quarter", "QuarterNum", "Month",
         "MonthName", "MonthShort", "WeekNum", "DayOfWeek", "IsWeekend", "FiscalYear"]
    )

    # 4. fact_sales.csv
    print(f"-> Generating fact_sales.csv ({NUM_TRANSACTIONS} transactions) ...")
    fact_rows = generate_fact_sales(NUM_TRANSACTIONS)
    write_csv(
        os.path.join(OUTPUT_DIR, "fact_sales.csv"),
        fact_rows,
        ["TransactionID", "DateKey", "CustomerID", "ProductID", "Region",
         "Channel", "Quantity", "UnitPrice", "DiscountPct", "DiscountAmt",
         "GrossRevenue", "NetRevenue", "NetProfit"]
    )

    print("\n[OK] All 4 Power BI tables generated successfully!")
    print(f"   Output directory: {OUTPUT_DIR}")
    print("\n   Next Steps:")
    print("   1. Open Power BI Desktop")
    print("   2. Home -> Get Data -> Text/CSV -> load each file")
    print("   3. Set relationships in Model view (see powerbi_instructions.md)")
    print("   4. Create DAX measures and build your report visuals!\n")


if __name__ == "__main__":
    main()
