"use client"

import { useEffect, useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
  Area,
  AreaChart,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  ComposedChart,
} from "recharts"
import { useFirebase } from "@/lib/firebase-context"
import { Loader2, TrendingUp, TrendingDown, AlertCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Define color palette
const COLORS = {
  primary: "#f97316", // Orange
  secondary: "#8b5cf6", // Purple
  tertiary: "#06b6d4", // Cyan
  quaternary: "#22c55e", // Green
  accent: "#f43f5e", // Pink
  background: "#f8fafc", // Light gray
  success: "#22c55e", // Green
  warning: "#f59e0b", // Amber
  danger: "#ef4444", // Red
  chart: ["#f97316", "#8b5cf6", "#06b6d4", "#22c55e", "#f43f5e", "#f59e0b", "#ec4899", "#0ea5e9", "#14b8a6", "#a855f7"],
}

// Custom tooltip formatter
const currencyFormatter = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function SalesOverview() {
  const { salesData, loading, error } = useFirebase()
  const [timeFrame, setTimeFrame] = useState("monthly")
  const [monthlySalesData, setMonthlySalesData] = useState<any[]>([])
  const [weeklySalesData, setWeeklySalesData] = useState<any[]>([])
  const [dailySalesData, setDailySalesData] = useState<any[]>([])
  const [categorySalesData, setCategorySalesData] = useState<any[]>([])
  const [regionSalesData, setRegionSalesData] = useState<any[]>([])
  const [yearlyComparisonData, setYearlyComparisonData] = useState<any[]>([])
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    totalItemsSold: 0,
    yearOverYearGrowth: 15, // Default value, would be calculated from historical data
    topSellingCategory: "",
    topSellingProduct: "",
    topRegion: "",
  })
  const [scaleType, setScaleType] = useState<"linear" | "log">("linear")

  // Process data when salesData changes
  useEffect(() => {
    if (salesData.length > 0) {
      // Process sales data to get monthly aggregates
      const monthlyData = processMonthlyData(salesData)
      setMonthlySalesData(monthlyData)

      // Process weekly data
      const weeklyData = processWeeklyData(salesData)
      setWeeklySalesData(weeklyData)

      // Process daily data
      const dailyData = processDailyData(salesData)
      setDailySalesData(dailyData)

      // Process category data
      const categoryData = processCategoryData(salesData)
      setCategorySalesData(categoryData)

      // Process region data
      const regionData = processRegionData(salesData)
      setRegionSalesData(regionData)

      // Process yearly comparison data
      const yearlyData = processYearlyComparisonData(salesData)
      setYearlyComparisonData(yearlyData)

      // Calculate metrics
      calculateMetrics(salesData)
    }
  }, [salesData])

  const processMonthlyData = (data: any[]) => {
    // Create an object to store data for each month of each year
    const monthlyData: Record<string, Record<string, { total: number; count: number; average: number }>> = {}

    // Get the current year and create a list of all months
    const currentYear = new Date().getFullYear()
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    // Initialize the data structure for the current year
    monthlyData[currentYear] = {}
    monthNames.forEach((month) => {
      monthlyData[currentYear][month] = { total: 0, count: 0, average: 0 }
    })

    // Group sales by year and month
    data.forEach((sale) => {
      const date = new Date(sale.saleDate)
      const year = date.getFullYear()
      const monthName = date.toLocaleString("default", { month: "short" })
      const revenue = sale.salePrice * sale.quantity

      // Initialize year if it doesn't exist
      if (!monthlyData[year]) {
        monthlyData[year] = {}
        monthNames.forEach((month) => {
          monthlyData[year][month] = { total: 0, count: 0, average: 0 }
        })
      }

      // Add data to the appropriate month
      if (monthlyData[year][monthName]) {
        monthlyData[year][monthName].total += revenue
        monthlyData[year][monthName].count += 1
      }
    })

    // Calculate averages and convert to array format for the chart
    // Focus on the current year for monthly view
    return monthNames.map((month) => {
      const monthData = monthlyData[currentYear][month]
      return {
        name: month,
        total: monthData.total,
        average: monthData.count > 0 ? monthData.total / monthData.count : 0,
        count: monthData.count,
      }
    })
  }

  const processWeeklyData = (data: any[]) => {
    const weeklyData: Record<string, { total: number; count: number; average: number }> = {}

    // Get the last 12 weeks of data
    const now = new Date()
    const twelveWeeksAgo = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000)

    // Initialize weeks
    for (let i = 0; i < 12; i++) {
      const weekStart = new Date(twelveWeeksAgo.getTime() + i * 7 * 24 * 60 * 60 * 1000)
      const weekKey = `Week ${i + 1}`
      weeklyData[weekKey] = { total: 0, count: 0, average: 0 }
    }

    // Group sales by week
    data.forEach((sale) => {
      const saleDate = new Date(sale.saleDate)
      if (saleDate >= twelveWeeksAgo) {
        const weeksDiff = Math.floor((saleDate.getTime() - twelveWeeksAgo.getTime()) / (7 * 24 * 60 * 60 * 1000))
        const weekKey = `Week ${Math.min(weeksDiff + 1, 12)}`
        const revenue = sale.salePrice * sale.quantity

        if (weeklyData[weekKey]) {
          weeklyData[weekKey].total += revenue
          weeklyData[weekKey].count += 1
        }
      }
    })

    // Calculate averages and convert to array
    return Object.entries(weeklyData).map(([name, data]) => ({
      name,
      total: data.total,
      average: data.count > 0 ? data.total / data.count : 0,
      count: data.count,
    }))
  }

  const processDailyData = (data: any[]) => {
    const dailyData: Record<string, { total: number; count: number; average: number }> = {}

    // Get the last 30 days of data
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    // Initialize days
    for (let i = 0; i < 30; i++) {
      const day = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000)
      const dayKey = day.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      dailyData[dayKey] = { total: 0, count: 0, average: 0 }
    }

    // Group sales by day
    data.forEach((sale) => {
      const saleDate = new Date(sale.saleDate)
      if (saleDate >= thirtyDaysAgo) {
        const dayKey = saleDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })
        const revenue = sale.salePrice * sale.quantity

        if (dailyData[dayKey]) {
          dailyData[dayKey].total += revenue
          dailyData[dayKey].count += 1
        }
      }
    })

    // Calculate averages and convert to array
    return Object.entries(dailyData).map(([name, data]) => ({
      name,
      total: data.total,
      average: data.count > 0 ? data.total / data.count : 0,
      count: data.count,
    }))
  }

  const processCategoryData = (data: any[]) => {
    const categories: Record<string, number> = {}

    // Group sales by category
    data.forEach((sale) => {
      if (sale.category) {
        const revenue = sale.salePrice * sale.quantity
        categories[sale.category] = (categories[sale.category] || 0) + revenue
      }
    })

    // Convert to array format for chart
    return Object.entries(categories)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }

  const processRegionData = (data: any[]) => {
    const regions: Record<string, number> = {}

    // Group sales by region
    data.forEach((sale) => {
      if (sale.region) {
        const revenue = sale.salePrice * sale.quantity
        regions[sale.region] = (regions[sale.region] || 0) + revenue
      }
    })

    // Convert to array format for chart
    return Object.entries(regions)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  }

  const processYearlyComparisonData = (data: any[]) => {
    const yearlyData: Record<string, Record<string, number>> = {}

    // Group sales by year and month
    data.forEach((sale) => {
      const date = new Date(sale.saleDate)
      const year = date.getFullYear().toString()
      const month = date.toLocaleString("default", { month: "short" })
      const revenue = sale.salePrice * sale.quantity

      if (!yearlyData[year]) {
        yearlyData[year] = {}
      }

      yearlyData[year][month] = (yearlyData[year][month] || 0) + revenue
    })

    // Convert to array format for chart
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    return months.map((month) => {
      const result: any = { month }

      Object.keys(yearlyData).forEach((year) => {
        result[year] = yearlyData[year][month] || 0
      })

      return result
    })
  }

  const calculateMetrics = (data: any[]) => {
    // Calculate basic metrics
    const totalRevenue = data.reduce((sum, item) => sum + item.salePrice * item.quantity, 0)
    const totalOrders = data.length
    const averageOrderValue = totalRevenue / totalOrders
    const totalItemsSold = data.reduce((sum, item) => sum + item.quantity, 0)

    // Find top selling category
    const categoryTotals: Record<string, number> = {}
    data.forEach((sale) => {
      if (sale.category) {
        categoryTotals[sale.category] = (categoryTotals[sale.category] || 0) + sale.salePrice * sale.quantity
      }
    })
    const topSellingCategory =
      Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])
        .map((entry) => entry[0])[0] || ""

    // Find top selling product
    const productTotals: Record<string, number> = {}
    data.forEach((sale) => {
      if (sale.productName) {
        productTotals[sale.productName] = (productTotals[sale.productName] || 0) + sale.salePrice * sale.quantity
      }
    })
    const topSellingProduct =
      Object.entries(productTotals)
        .sort((a, b) => b[1] - a[1])
        .map((entry) => entry[0])[0] || ""

    // Find top region
    const regionTotals: Record<string, number> = {}
    data.forEach((sale) => {
      if (sale.region) {
        regionTotals[sale.region] = (regionTotals[sale.region] || 0) + sale.salePrice * sale.quantity
      }
    })
    const topRegion =
      Object.entries(regionTotals)
        .sort((a, b) => b[1] - a[1])
        .map((entry) => entry[0])[0] || ""

    setMetrics({
      totalRevenue,
      totalOrders,
      averageOrderValue,
      totalItemsSold,
      yearOverYearGrowth: 15, // This would be calculated from historical data
      topSellingCategory,
      topSellingProduct,
      topRegion,
    })
  }

  // Calculate growth rates for KPI cards
  const calculateGrowth = (data: any[], field: string): number => {
    if (data.length < 2) return 0

    // Sort data by month (assuming data is already in chronological order)
    const sortedData = [...data]

    // Get the last two months with data
    const lastMonth = sortedData[sortedData.length - 1]
    const previousMonth = sortedData[sortedData.length - 2]

    if (!lastMonth || !previousMonth) return 0

    // Calculate growth rate
    const growth = ((lastMonth[field] - previousMonth[field]) / previousMonth[field]) * 100
    return Math.round(growth)
  }

  // Memoized growth calculations
  const revenueGrowth = useMemo(() => calculateGrowth(monthlySalesData, "total"), [monthlySalesData])
  const ordersGrowth = useMemo(() => calculateGrowth(monthlySalesData, "count"), [monthlySalesData])
  const aovGrowth = useMemo(() => calculateGrowth(monthlySalesData, "average"), [monthlySalesData])

  // Custom tooltip component for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="font-medium">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="flex items-center justify-between gap-2">
              <span>{entry.name}:</span>
              <span className="font-semibold">{currencyFormatter.format(entry.value)}</span>
            </p>
          ))}
          {timeFrame === "monthly" && payload[0] && (
            <div className="mt-2 pt-2 border-t text-xs text-gray-500">
              <p>Orders: {payload[0].payload.count}</p>
            </div>
          )}
        </div>
      )
    }
    return null
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error loading sales data</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="overflow-hidden border-l-4" style={{ borderLeftColor: COLORS.primary }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <div className={`rounded-full p-1 ${revenueGrowth >= 0 ? "bg-green-100" : "bg-red-100"}`}>
              {revenueGrowth >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currencyFormatter.format(metrics.totalRevenue)}</div>
            <div className="flex items-center mt-1">
              <Badge variant={revenueGrowth >= 0 ? "success" : "destructive"} className="mr-2">
                {revenueGrowth >= 0 ? "+" : ""}
                {revenueGrowth}%
              </Badge>
              <p className="text-xs text-muted-foreground">from previous month</p>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-l-4" style={{ borderLeftColor: COLORS.secondary }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <div className={`rounded-full p-1 ${ordersGrowth >= 0 ? "bg-green-100" : "bg-red-100"}`}>
              {ordersGrowth >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalOrders}</div>
            <div className="flex items-center mt-1">
              <Badge variant={ordersGrowth >= 0 ? "success" : "destructive"} className="mr-2">
                {ordersGrowth >= 0 ? "+" : ""}
                {ordersGrowth}%
              </Badge>
              <p className="text-xs text-muted-foreground">from previous month</p>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-l-4" style={{ borderLeftColor: COLORS.tertiary }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
            <div className={`rounded-full p-1 ${aovGrowth >= 0 ? "bg-green-100" : "bg-red-100"}`}>
              {aovGrowth >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currencyFormatter.format(metrics.averageOrderValue)}</div>
            <div className="flex items-center mt-1">
              <Badge variant={aovGrowth >= 0 ? "success" : "destructive"} className="mr-2">
                {aovGrowth >= 0 ? "+" : ""}
                {aovGrowth}%
              </Badge>
              <p className="text-xs text-muted-foreground">from previous month</p>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-l-4" style={{ borderLeftColor: COLORS.quaternary }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items Sold</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalItemsSold}</div>
            <div className="flex items-center mt-1">
              <Badge variant="outline" className="mr-2">
                Top: {metrics.topSellingProduct.substring(0, 15)}...
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Revenue Trends</CardTitle>
              <div className="flex gap-2">
                <Select value={timeFrame} onValueChange={setTimeFrame}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select time frame" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily (30 days)</SelectItem>
                    <SelectItem value="weekly">Weekly (12 weeks)</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Year-over-Year</SelectItem>
                  </SelectContent>
                </Select>
                <Select defaultValue="linear" onValueChange={(value) => setScaleType(value)}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="Scale" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="linear">Linear</SelectItem>
                    <SelectItem value="log">Logarithmic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <CardDescription>
              {timeFrame === "daily"
                ? "Daily revenue breakdown for the last 30 days"
                : timeFrame === "weekly"
                  ? "Weekly revenue breakdown for the last 12 weeks"
                  : timeFrame === "monthly"
                    ? "Monthly revenue breakdown for the current year"
                    : "Year-over-year revenue comparison"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                {timeFrame === "yearly" ? (
                  <AreaChart data={yearlyComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => {
                        if (value >= 1000000) return `R${(value / 1000000).toFixed(1)}M`
                        if (value >= 1000) return `R${(value / 1000).toFixed(0)}k`
                        return `R${value}`
                      }}
                      domain={["dataMin - 1000", "dataMax + 1000"]}
                      scale={scaleType}
                      padding={{ top: 20, bottom: 20 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <defs>
                      {Object.keys(yearlyComparisonData[0] || {})
                        .filter((key) => key !== "month")
                        .map((year, index) => (
                          <linearGradient key={year} id={`color${year}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.chart[index % COLORS.chart.length]} stopOpacity={0.8} />
                            <stop
                              offset="95%"
                              stopColor={COLORS.chart[index % COLORS.chart.length]}
                              stopOpacity={0.1}
                            />
                          </linearGradient>
                        ))}
                    </defs>
                    {Object.keys(yearlyComparisonData[0] || {})
                      .filter((key) => key !== "month")
                      .map((year, index) => (
                        <Area
                          key={year}
                          type="monotone"
                          dataKey={year}
                          name={`${year} Revenue`}
                          stroke={COLORS.chart[index % COLORS.chart.length]}
                          fillOpacity={1}
                          fill={`url(#color${year})`}
                        />
                      ))}
                  </AreaChart>
                ) : (
                  <ComposedChart
                    data={
                      timeFrame === "daily"
                        ? dailySalesData
                        : timeFrame === "weekly"
                          ? weeklySalesData
                          : monthlySalesData
                    }
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="name"
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      angle={timeFrame === "daily" ? -45 : 0}
                      textAnchor={timeFrame === "daily" ? "end" : "middle"}
                      height={timeFrame === "daily" ? 80 : 60}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => {
                        if (value >= 1000000) return `R${(value / 1000000).toFixed(1)}M`
                        if (value >= 1000) return `R${(value / 1000).toFixed(0)}k`
                        return `R${value}`
                      }}
                      domain={["dataMin - 100", "dataMax + 100"]}
                      scale={scaleType}
                      padding={{ top: 20, bottom: 20 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <defs>
                      <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.8} />
                        <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0.1} />
                      </linearGradient>
                    </defs>
                    <Bar
                      dataKey="total"
                      name="Revenue"
                      fill="url(#colorTotal)"
                      radius={[4, 4, 0, 0]}
                      barSize={timeFrame === "daily" ? 15 : 30}
                    />
                    <Line
                      type="monotone"
                      dataKey="average"
                      name="Avg. Order Value"
                      stroke={COLORS.secondary}
                      strokeWidth={2}
                      dot={{ r: timeFrame === "daily" ? 2 : 4, fill: COLORS.secondary }}
                      activeDot={{ r: timeFrame === "daily" ? 4 : 6 }}
                    />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
            <CardDescription>Revenue distribution across product categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySalesData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {categorySalesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS.chart[index % COLORS.chart.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => currencyFormatter.format(value as number)}
                    labelFormatter={(name) => `Category: ${name}`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Regional Performance</CardTitle>
            <CardDescription>Sales distribution by region</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionSalesData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis
                    type="number"
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `R${value / 1000}k`}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={60}
                  />
                  <Tooltip
                    formatter={(value) => currencyFormatter.format(value as number)}
                    labelFormatter={(name) => `Region: ${name}`}
                  />
                  <defs>
                    <linearGradient id="colorRegion" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={COLORS.tertiary} stopOpacity={0.8} />
                      <stop offset="100%" stopColor={COLORS.quaternary} stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <Bar dataKey="value" name="Revenue" fill="url(#colorRegion)" radius={[0, 4, 4, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales Insights</CardTitle>
            <CardDescription>Key metrics and observations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Top Selling Category</p>
                  <p className="text-2xl font-bold">{metrics.topSellingCategory}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                  <div className="h-8 w-8 rounded-full" style={{ backgroundColor: COLORS.primary }}></div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Top Selling Product</p>
                  <p className="text-2xl font-bold">{metrics.topSellingProduct}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <div className="h-8 w-8 rounded-full" style={{ backgroundColor: COLORS.secondary }}></div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Top Performing Region</p>
                  <p className="text-2xl font-bold">{metrics.topRegion}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-cyan-100 flex items-center justify-center">
                  <div className="h-8 w-8 rounded-full" style={{ backgroundColor: COLORS.tertiary }}></div>
                </div>
              </div>

              <div className="pt-2">
                <p className="text-sm font-medium mb-2">Key Observations</p>
                <ul className="text-sm space-y-1">
                  <li className="flex items-center">
                    <div className="h-2 w-2 rounded-full mr-2" style={{ backgroundColor: COLORS.primary }}></div>
                    {metrics.topSellingCategory} generates {currencyFormatter.format(categorySalesData[0]?.value || 0)}{" "}
                    in revenue
                  </li>
                  <li className="flex items-center">
                    <div className="h-2 w-2 rounded-full mr-2" style={{ backgroundColor: COLORS.secondary }}></div>
                    {metrics.topRegion} accounts for{" "}
                    {Math.round(((regionSalesData[0]?.value || 0) / metrics.totalRevenue) * 100)}% of total sales
                  </li>
                  <li className="flex items-center">
                    <div className="h-2 w-2 rounded-full mr-2" style={{ backgroundColor: COLORS.tertiary }}></div>
                    Average order value is {currencyFormatter.format(metrics.averageOrderValue)}
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
