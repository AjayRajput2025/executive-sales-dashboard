# Power BI Setup Guide — Executive Sales Dashboard

This guide walks you through loading the generated Star Schema tables into Power BI Desktop, 
defining relationships, and writing essential DAX measures for the Executive Sales Dashboard.

---

## 1. Generated Data Files

After running `python generate_powerbi_data.py`, the following files will be in `./powerbi_data/`:

| File | Type | Rows | Description |
|------|------|------|-------------|
| `fact_sales.csv` | Fact Table | 1,000 | Core transaction records |
| `dim_customers.csv` | Dimension | 15 | Customer names and segments |
| `dim_products.csv` | Dimension | 12 | Products, categories, pricing |
| `dim_calendar.csv` | Dimension | 542 | Date hierarchy for time intelligence |

---

## 2. Load Data into Power BI Desktop

1. Open **Power BI Desktop**
2. Click **Home → Get Data → Text/CSV**
3. Load each of the 4 CSV files in this order:
   - `dim_calendar.csv`
   - `dim_customers.csv`
   - `dim_products.csv`
   - `fact_sales.csv`
4. In the **Transform Data (Power Query)** window, verify column types:
   - `DateKey` → **Whole Number**
   - `NetRevenue`, `NetProfit`, `UnitPrice` → **Decimal Number**
   - `Quantity`, `DiscountPct` → **Whole Number**
5. Click **Close & Apply**

---

## 3. Star Schema Relationships (Model View)

Go to the **Model** view (left sidebar icon) and create these relationships:

```
fact_sales.DateKey    --> dim_calendar.DateKey    (Many-to-One)
fact_sales.CustomerID --> dim_customers.CustomerID (Many-to-One)
fact_sales.ProductID  --> dim_products.ProductID   (Many-to-One)
```

**Schema Diagram:**

```
                    +------------------+
                    |  dim_calendar    |
                    |------------------|
                    | DateKey (PK)     |
                    | Date             |
                    | Year             |
                    | Quarter          |
                    | MonthName        |
                    | ...              |
                    +--------+---------+
                             |
                    DateKey  |
              +--------------+--------------+
              |         fact_sales          |
              |-----------------------------|
              | TransactionID (PK)          |
              | DateKey (FK) ---------------+
              | CustomerID (FK) ------+
              | ProductID (FK) ---+   |
              | Region            |   |
              | Channel           |   |
              | Quantity          |   |
              | NetRevenue        |   |
              | NetProfit         |   |
              +-------------------+---+
                                  |   |
              +-------------------+   +------------------+
              |    dim_products   |   |   dim_customers  |
              |-------------------|   |------------------|
              | ProductID (PK)    |   | CustomerID (PK)  |
              | ProductName       |   | CustomerName     |
              | Category          |   | Segment          |
              | UnitPrice         |   +------------------+
              | MarginPct         |
              +-------------------+
```

---

## 4. Key DAX Measures

Create a new **Measures Table** (blank table called `_Measures`) and add these DAX formulas:

### Revenue & Profit Measures

```dax
-- Total Gross Revenue
Total Gross Revenue = SUM(fact_sales[GrossRevenue])

-- Total Net Revenue (after discount)
Total Net Revenue = SUM(fact_sales[NetRevenue])

-- Total Net Profit
Total Net Profit = SUM(fact_sales[NetProfit])

-- Gross Profit Margin %
Gross Margin % = 
DIVIDE([Total Net Profit], [Total Net Revenue], 0) * 100

-- Total Transactions (Order Count)
Total Orders = COUNTROWS(fact_sales)

-- Average Order Value (AOV)
Avg Order Value = DIVIDE([Total Net Revenue], [Total Orders], 0)

-- Total Quantity Sold
Total Quantity = SUM(fact_sales[Quantity])

-- Average Discount %
Avg Discount % = AVERAGE(fact_sales[DiscountPct])
```

### Time Intelligence Measures

```dax
-- Previous Month Revenue
Prev Month Revenue = 
CALCULATE(
    [Total Net Revenue],
    DATEADD(dim_calendar[Date], -1, MONTH)
)

-- Month-over-Month (MoM) Revenue Growth %
MoM Revenue Growth % = 
VAR CurrentRev = [Total Net Revenue]
VAR PrevRev    = [Prev Month Revenue]
RETURN
DIVIDE(CurrentRev - PrevRev, PrevRev, 0) * 100

-- Year-to-Date (YTD) Revenue
YTD Revenue = 
CALCULATE(
    [Total Net Revenue],
    DATESYTD(dim_calendar[Date])
)

-- Same Period Last Year Revenue (SPLY)
SPLY Revenue = 
CALCULATE(
    [Total Net Revenue],
    SAMEPERIODLASTYEAR(dim_calendar[Date])
)

-- YoY Revenue Growth %
YoY Revenue Growth % = 
DIVIDE([Total Net Revenue] - [SPLY Revenue], [SPLY Revenue], 0) * 100
```

### Ranking & Top N Measures

```dax
-- Top Category by Revenue
Top Category = 
CALCULATE(
    FIRSTNONBLANK(dim_products[Category], 1),
    TOPN(1, VALUES(dim_products[Category]), [Total Net Revenue], DESC)
)

-- Top Customer by Revenue
Top Customer = 
CALCULATE(
    FIRSTNONBLANK(dim_customers[CustomerName], 1),
    TOPN(1, VALUES(dim_customers[CustomerName]), [Total Net Revenue], DESC)
)

-- Revenue Rank by Region
Region Revenue Rank = 
RANKX(
    ALL(fact_sales[Region]),
    [Total Net Revenue],
    ,
    DESC,
    DENSE
)
```

---

## 5. Recommended Dashboard Visuals Layout

### Page 1 — Executive Summary
| Visual | Fields |
|--------|--------|
| **Card** | Total Net Revenue |
| **Card** | Total Net Profit |
| **Card** | Gross Margin % |
| **Card** | Total Orders |
| **Line Chart** | Axis: MonthName, Values: Total Net Revenue, SPLY Revenue |
| **Clustered Bar** | Axis: Region, Values: Total Net Revenue |
| **Donut Chart** | Legend: Category, Values: Total Net Revenue |
| **Slicer** | Year |
| **Slicer** | Quarter |

### Page 2 — Product & Customer Analytics
| Visual | Fields |
|--------|--------|
| **Matrix** | Rows: Category, Columns: Quarter, Values: Total Net Revenue |
| **Bar Chart** | Axis: CustomerName, Values: Total Net Revenue, sorted DESC |
| **Scatter Plot** | X: Avg Discount %, Y: Gross Margin %, Size: Total Orders |
| **Table** | CustomerName, Segment, Total Net Revenue, Total Orders |

### Page 3 — Sales Channel & Trend Analysis
| Visual | Fields |
|--------|--------|
| **Stacked Bar** | Axis: MonthName, Legend: Channel, Values: Total Net Revenue |
| **Waterfall** | Axis: MonthName, Values: MoM Revenue Growth % |
| **KPI Visual** | Value: Total Net Revenue, Target: SPLY Revenue |
| **Table** | TransactionID, Date, CustomerName, ProductName, NetRevenue |

---

## 6. Useful Power BI Formatting Tips

- Use **Conditional Formatting** on the Revenue column to highlight high/low values (green/red color scale).
- Enable **Cross-Filtering** between charts so clicking a region filters the product chart.
- Set the **Date table** property on `dim_calendar` by right-clicking it in the Model view → "Mark as Date Table" → select `Date` column.
- Add **Page-level Filters** for Year and Quarter so all visuals on a page filter together.
- Use **Bookmarks** to create a "Reset Filters" button for executives.

---

## 7. Publishing

Once your report is complete:
1. Click **File → Publish → Publish to Power BI**
2. Select your workspace
3. Share the report link or embed it in SharePoint/Teams for stakeholder access

---

*Generated by Executive Sales Dashboard Data Analyst Project*
