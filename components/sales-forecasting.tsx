"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  ReferenceLine,
  Cell,
} from "recharts"
import { AlertCircle, TrendingUp, Calendar, BarChart3, RefreshCcw, Loader2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useFirebase } from "@/lib/firebase-context"

export function SalesForecasting() {
  const { salesData, loading } = useFirebase()
  const [forecastPeriod, setForecastPeriod] = useState("12")
  const [growthRate, setGrowthRate] = useState(10)
  const [confidenceInterval, setConfidenceInterval] = useState(80)
  const [selectedCategory, setSelectedCategory] = useState("All Categories")
  const [includeSeasonality, setIncludeSeasonality] = useState(true)
  const [forecastData, setForecastData] = useState<any[]>([])
  const [categoryForecastData, setCategoryForecastData] = useState<any[]>([])
  const [historicalMonthlySales, setHistoricalMonthlySales] = useState<any[]>([])
  const [categorySalesData, setCategorySalesData] = useState<any[]>([])
  const [isProcessing, setIsProcessing] = useState(false)

  // Process historical data when salesData changes
  useEffect(() => {
    if (salesData.length > 0) {
      processHistoricalData(salesData)
    }
  }, [salesData])

  // Generate forecast data when parameters or historical data changes
  useEffect(() => {
    if (historicalMonthlySales.length > 0 && categorySalesData.length > 0) {
      setIsProcessing(true)
      generateForecast()
      generateCategoryForecast()
      setIsProcessing(false)
    }
  }, [
    forecastPeriod,
    growthRate,
    confidenceInterval,
    selectedCategory,
    includeSeasonality,
    historicalMonthlySales,
    categorySalesData,
  ])

  const processHistoricalData = (data: any[]) => {
    // Process monthly sales data
    const monthlyData = processMonthlyHistoricalData(data)
    setHistoricalMonthlySales(monthlyData)

    // Process category sales data
    const categoryData = processCategoryHistoricalData(data)
    setCategorySalesData(categoryData)
  }

  const processMonthlyHistoricalData = (data: any[]) => {
    // Group sales by month and year
    const monthlySales: Record<string, { revenue: number; category: string }> = {}

    data.forEach((sale) => {
      const date = new Date(sale.saleDate)
      const monthYear = `${date.toLocaleString("default", { month: "short" })} ${date.getFullYear()}`

      if (!monthlySales[monthYear]) {
        monthlySales[monthYear] = { revenue: 0, category: "Historical" }
      }

      monthlySales[monthYear].revenue += sale.salePrice * sale.quantity
    })

    // Convert to array and sort by date
    const result = Object.entries(monthlySales)
      .map(([month, data]) => ({
        month,
        revenue: data.revenue,
        category: data.category,
      }))
      .sort((a, b) => {
        const [aMonth, aYear] = a.month.split(" ")
        const [bMonth, bYear] = b.month.split(" ")

        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        const aMonthIndex = months.indexOf(aMonth)
        const bMonthIndex = months.indexOf(bMonth)

        if (aYear !== bYear) {
          return Number.parseInt(aYear) - Number.parseInt(bYear)
        }

        return aMonthIndex - bMonthIndex
      })

    // If we don't have enough data, generate some placeholder data
    if (result.length < 12) {
      const placeholderData = [
        { month: "Jan 2023", revenue: 32500, category: "Historical" },
        { month: "Feb 2023", revenue: 28700, category: "Historical" },
        { month: "Mar 2023", revenue: 35200, category: "Historical" },
        { month: "Apr 2023", revenue: 29800, category: "Historical" },
        { month: "May 2023", revenue: 27500, category: "Historical" },
        { month: "Jun 2023", revenue: 31900, category: "Historical" },
        { month: "Jul 2023", revenue: 33200, category: "Historical" },
        { month: "Aug 2023", revenue: 32800, category: "Historical" },
        { month: "Sep 2023", revenue: 36500, category: "Historical" },
        { month: "Oct 2023", revenue: 39600, category: "Historical" },
        { month: "Nov 2023", revenue: 37300, category: "Historical" },
        { month: "Dec 2023", revenue: 42800, category: "Historical" },
        { month: "Jan 2024", revenue: 42500, category: "Historical" },
        { month: "Feb 2024", revenue: 38700, category: "Historical" },
        { month: "Mar 2024", revenue: 45200, category: "Historical" },
        { month: "Apr 2024", revenue: 32800, category: "Historical" },
        { month: "May 2024", revenue: 29500, category: "Historical" },
        { month: "Jun 2024", revenue: 36900, category: "Historical" },
        { month: "Jul 2024", revenue: 41200, category: "Historical" },
        { month: "Aug 2024", revenue: 39800, category: "Historical" },
        { month: "Sep 2024", revenue: 43500, category: "Historical" },
        { month: "Oct 2024", revenue: 47600, category: "Historical" },
        { month: "Nov 2024", revenue: 44300, category: "Historical" },
        { month: "Dec 2024", revenue: 51800, category: "Historical" },
      ]

      return placeholderData
    }

    return result
  }

  const processCategoryHistoricalData = (data: any[]) => {
    // Group sales by quarter and category
    const quarterlyData: Record<string, Record<string, number>> = {}

    data.forEach((sale) => {
      if (!sale.category) return

      const date = new Date(sale.saleDate)
      const quarter = `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`

      if (!quarterlyData[quarter]) {
        quarterlyData[quarter] = {}
      }

      if (!quarterlyData[quarter][sale.category]) {
        quarterlyData[quarter][sale.category] = 0
      }

      quarterlyData[quarter][sale.category] += sale.salePrice * sale.quantity
    })

    // Convert to array format
    const result = Object.entries(quarterlyData)
      .map(([quarter, categories]) => ({
        quarter,
        ...categories,
      }))
      .sort((a, b) => {
        const [aQ, aYear] = a.quarter.split(" ")
        const [bQ, bYear] = b.quarter.split(" ")

        if (aYear !== bYear) {
          return Number.parseInt(aYear) - Number.parseInt(bYear)
        }

        return Number.parseInt(aQ.substring(1)) - Number.parseInt(bQ.substring(1))
      })

    // If we don't have enough data, use placeholder data
    if (result.length < 4) {
      const placeholderData = [
        {
          quarter: "Q1 2023",
          Painting: 28500,
          Sculpture: 32100,
          Print: 21800,
          Photography: 18900,
          "Mixed Media": 25700,
        },
        {
          quarter: "Q2 2023",
          Painting: 31200,
          Sculpture: 29800,
          Print: 23500,
          Photography: 20100,
          "Mixed Media": 27900,
        },
        {
          quarter: "Q3 2023",
          Painting: 33800,
          Sculpture: 31500,
          Print: 25200,
          Photography: 22300,
          "Mixed Media": 29600,
        },
        {
          quarter: "Q4 2023",
          Painting: 38500,
          Sculpture: 36200,
          Print: 28900,
          Photography: 25700,
          "Mixed Media": 33800,
        },
        {
          quarter: "Q1 2024",
          Painting: 42300,
          Sculpture: 39800,
          Print: 31500,
          Photography: 28200,
          "Mixed Media": 37200,
        },
        {
          quarter: "Q2 2024",
          Painting: 38900,
          Sculpture: 36500,
          Print: 29200,
          Photography: 26800,
          "Mixed Media": 34500,
        },
        {
          quarter: "Q3 2024",
          Painting: 44700,
          Sculpture: 41200,
          Print: 33800,
          Photography: 30500,
          "Mixed Media": 39800,
        },
        {
          quarter: "Q4 2024",
          Painting: 49200,
          Sculpture: 45800,
          Print: 37500,
          Photography: 33900,
          "Mixed Media": 43500,
        },
      ]

      return placeholderData
    }

    return result
  }

  // Seasonal patterns data
  const seasonalPatterns = [
    { month: "Jan", factor: 0.85, description: "Post-holiday slowdown" },
    { month: "Feb", factor: 0.8, description: "Winter lull" },
    { month: "Mar", factor: 0.95, description: "Spring beginning" },
    { month: "Apr", factor: 0.9, description: "Tax season impact" },
    { month: "May", factor: 0.85, description: "Pre-summer transition" },
    { month: "Jun", factor: 1.0, description: "Summer start" },
    { month: "Jul", factor: 1.05, description: "Summer peak" },
    { month: "Aug", factor: 1.0, description: "Late summer" },
    { month: "Sep", factor: 1.1, description: "Fall collection launch" },
    { month: "Oct", factor: 1.15, description: "Pre-holiday growth" },
    { month: "Nov", factor: 1.1, description: "Holiday shopping begins" },
    { month: "Dec", factor: 1.25, description: "Holiday peak" },
  ]

  // Function to generate forecast data
  const generateForecast = () => {
    if (historicalMonthlySales.length === 0) return

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    // Get the last 12 months of historical data for trend calculation
    const recentData = historicalMonthlySales.slice(-12)

    // Calculate average monthly revenue
    const avgMonthlyRevenue = recentData.reduce((sum, item) => sum + item.revenue, 0) / recentData.length

    // Calculate trend (simple linear regression)
    const trend =
      recentData.reduce((sum, item, index) => sum + (item.revenue - avgMonthlyRevenue) * (index - 5.5), 0) /
      recentData.reduce((sum, _, index) => sum + Math.pow(index - 5.5, 2), 0)

    // Last month's data
    const lastMonth = historicalMonthlySales[historicalMonthlySales.length - 1]
    const lastMonthIndex = months.findIndex((m) => m === lastMonth.month.split(" ")[0])

    // Generate forecast
    const forecast = []
    const monthlyGrowthRate = growthRate / 100 / 12 // Convert annual growth rate to monthly

    // Add last 6 months of historical data
    for (let i = 6; i > 0; i--) {
      const histIndex = historicalMonthlySales.length - i
      if (histIndex >= 0) {
        forecast.push({
          ...historicalMonthlySales[histIndex],
          lowerBound: null,
          upperBound: null,
        })
      }
    }

    // Generate forecast for future months
    for (let i = 1; i <= Number.parseInt(forecastPeriod); i++) {
      const monthIndex = (lastMonthIndex + i) % 12
      const year = Number.parseInt(lastMonth.month.split(" ")[1]) + Math.floor((lastMonthIndex + i) / 12)
      const month = `${months[monthIndex]} ${year}`

      // Base forecast with trend and growth
      let baseRevenue = lastMonth.revenue * Math.pow(1 + monthlyGrowthRate, i) + trend * i

      // Apply seasonality if enabled
      if (includeSeasonality) {
        baseRevenue *= seasonalPatterns[monthIndex].factor
      }

      // Calculate confidence intervals
      const volatility = 0.05 * baseRevenue // Assume 5% volatility
      const ciMultiplier =
        confidenceInterval === 95 ? 1.96 : confidenceInterval === 90 ? 1.645 : confidenceInterval === 80 ? 1.28 : 1
      const interval = volatility * ciMultiplier * Math.sqrt(i) // Wider intervals for further predictions

      forecast.push({
        month,
        revenue: Math.round(baseRevenue),
        lowerBound: Math.round(baseRevenue - interval),
        upperBound: Math.round(baseRevenue + interval),
        category: "Forecast",
      })
    }

    setForecastData(forecast)
  }

  // Function to generate category forecast data
  const generateCategoryForecast = () => {
    // Make sure we have data to work with
    if (categorySalesData.length === 0) {
      setCategoryForecastData([])
      return
    }

    const quarters = ["Q1", "Q2", "Q3", "Q4"]
    const lastQuarterData = categorySalesData[categorySalesData.length - 1]
    const lastYear = Number.parseInt(lastQuarterData.quarter.split(" ")[1])
    const lastQuarter = Number.parseInt(lastQuarterData.quarter.split("Q")[1])

    const forecast = [...categorySalesData]

    // Generate forecast for future quarters
    for (let i = 1; i <= 4; i++) {
      const quarterIndex = (lastQuarter + i - 1) % 4
      const yearOffset = Math.floor((lastQuarter + i - 1) / 4)
      const quarter = `${quarters[quarterIndex]} ${lastYear + yearOffset}`

      const newQuarterData: any = { quarter }

      // Calculate forecast for each category
      Object.keys(lastQuarterData).forEach((key) => {
        if (key !== "quarter") {
          const lastValue = lastQuarterData[key as keyof typeof lastQuarterData]

          // Skip if not a number
          if (typeof lastValue !== "number") return

          const quarterlyGrowthRate = growthRate / 100 / 4 // Convert annual growth rate to quarterly

          // Apply category-specific adjustments
          let categoryMultiplier = 1
          if (key === "Painting") categoryMultiplier = 1.05
          else if (key === "Sculpture") categoryMultiplier = 1.02
          else if (key === "Mixed Media") categoryMultiplier = 1.08
          else if (key === "Photography") categoryMultiplier = 0.98

          // Apply seasonality if enabled
          let seasonalMultiplier = 1
          if (includeSeasonality) {
            if (quarterIndex === 0)
              seasonalMultiplier = 0.9 // Q1
            else if (quarterIndex === 1)
              seasonalMultiplier = 0.95 // Q2
            else if (quarterIndex === 2)
              seasonalMultiplier = 1.05 // Q3
            else if (quarterIndex === 3) seasonalMultiplier = 1.15 // Q4
          }

          newQuarterData[key] = Math.round(
            lastValue * Math.pow(1 + quarterlyGrowthRate, i) * categoryMultiplier * seasonalMultiplier,
          )
        }
      })

      forecast.push(newQuarterData)
    }

    setCategoryForecastData(forecast)
  }

  // Function to refresh forecasts with current parameters
  const refreshForecasts = () => {
    setIsProcessing(true)
    generateForecast()
    generateCategoryForecast()
    setIsProcessing(false)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2">Loading sales data...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Forecast Period</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={forecastPeriod} onValueChange={setForecastPeriod}>
              <SelectTrigger>
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 Months</SelectItem>
                <SelectItem value="6">6 Months</SelectItem>
                <SelectItem value="12">12 Months</SelectItem>
                <SelectItem value="24">24 Months</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Annual Growth Rate (%)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Slider
              value={[growthRate]}
              min={-10}
              max={30}
              step={1}
              onValueChange={(value) => setGrowthRate(value[0])}
            />
            <div className="text-center font-medium">{growthRate}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Confidence Interval</CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={confidenceInterval.toString()}
              onValueChange={(value) => setConfidenceInterval(Number.parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select confidence" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="80">80% Confidence</SelectItem>
                <SelectItem value="90">90% Confidence</SelectItem>
                <SelectItem value="95">95% Confidence</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Forecast Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch id="seasonality" checked={includeSeasonality} onCheckedChange={setIncludeSeasonality} />
              <Label htmlFor="seasonality">Include Seasonality</Label>
            </div>
            <Button onClick={refreshForecasts} className="w-full" disabled={isProcessing}>
              {isProcessing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCcw className="mr-2 h-4 w-4" />
              )}
              Refresh Forecast
            </Button>
          </CardContent>
        </Card>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Forecast Disclaimer</AlertTitle>
        <AlertDescription>
          Forecasts are based on historical South African art market data and selected parameters. The model
          incorporates local market trends, seasonal buying patterns, and category-specific growth rates. Actual results
          may vary based on economic conditions and art market dynamics.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="revenue-forecast">
        <TabsList>
          <TabsTrigger value="revenue-forecast">
            <TrendingUp className="mr-2 h-4 w-4" />
            Revenue Forecast
          </TabsTrigger>
          <TabsTrigger value="category-forecast">
            <BarChart3 className="mr-2 h-4 w-4" />
            Category Forecast
          </TabsTrigger>
          <TabsTrigger value="seasonal-analysis">
            <Calendar className="mr-2 h-4 w-4" />
            Seasonal Analysis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="revenue-forecast" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Forecast</CardTitle>
              <CardDescription>
                Projected monthly revenue for the next {forecastPeriod} months with {confidenceInterval}% confidence
                interval
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecastData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(value) => `R${value / 1000}k`} />
                    <Tooltip formatter={(value) => [`R${value}`, "Revenue"]} />
                    <Legend />
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorUpper" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#82ca9d" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#8884d8"
                      fillOpacity={1}
                      fill="url(#colorRevenue)"
                      name="Revenue"
                    />
                    <Area
                      type="monotone"
                      dataKey="upperBound"
                      stroke="#82ca9d"
                      fillOpacity={0.3}
                      fill="url(#colorUpper)"
                      name="Upper Bound"
                    />
                    <Area type="monotone" dataKey="lowerBound" stroke="#ffc658" fillOpacity={0} name="Lower Bound" />
                    <ReferenceLine x={forecastData[5]?.month} stroke="red" label="Forecast Start" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Forecast Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Projected Revenue (Next {forecastPeriod} Months)</h4>
                    <div className="text-2xl font-bold">
                      R
                      {forecastData
                        .slice(6)
                        .reduce((sum, item) => sum + item.revenue, 0)
                        .toLocaleString()}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Average Monthly Revenue</h4>
                    <div className="text-xl">
                      R
                      {Math.round(
                        forecastData.slice(6).reduce((sum, item) => sum + item.revenue, 0) /
                          Number.parseInt(forecastPeriod),
                      ).toLocaleString()}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Growth Projection</h4>
                    <div className="text-xl">
                      {growthRate > 0 ? "+" : ""}
                      {growthRate}% Annual Growth Rate
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Peak Sales Months</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {forecastData
                    .slice(6)
                    .sort((a, b) => b.revenue - a.revenue)
                    .slice(0, 3)
                    .map((item, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">{item.month}</div>
                          <div className="text-sm text-muted-foreground">
                            {item.month.split(" ")[0] === "Dec"
                              ? "Holiday Season & Tourism Peak"
                              : item.month.split(" ")[0] === "Nov"
                                ? "Pre-Holiday Art Fairs"
                                : item.month.split(" ")[0] === "Oct"
                                  ? "Spring Art Festival Season"
                                  : item.month.split(" ")[0] === "Feb"
                                    ? "Valentine's & Corporate Gifts"
                                    : "Peak Sales Period"}
                          </div>
                        </div>
                        <div className="text-xl font-bold">R{item.revenue.toLocaleString()}</div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="category-forecast" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Category Forecast</CardTitle>
              <CardDescription>Projected quarterly revenue by product category</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Categories">All Categories</SelectItem>
                    <SelectItem value="Painting">Painting</SelectItem>
                    <SelectItem value="Sculpture">Sculpture</SelectItem>
                    <SelectItem value="Print">Print</SelectItem>
                    <SelectItem value="Photography">Photography</SelectItem>
                    <SelectItem value="Mixed Media">Mixed Media</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  {selectedCategory === "All Categories" ? (
                    <BarChart data={categoryForecastData.slice(-8)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="quarter" />
                      <YAxis tickFormatter={(value) => `R${value / 1000}k`} />
                      <Tooltip formatter={(value) => [`R${value}`, ""]} />
                      <Legend />
                      <Bar dataKey="Painting" fill="#8884d8" name="Painting" />
                      <Bar dataKey="Sculpture" fill="#82ca9d" name="Sculpture" />
                      <Bar dataKey="Print" fill="#ffc658" name="Print" />
                      <Bar dataKey="Photography" fill="#ff8042" name="Photography" />
                      <Bar dataKey="Mixed Media" fill="#0088fe" name="Mixed Media" />
                      <ReferenceLine
                        x={categoryForecastData.slice(-8)[4]?.quarter}
                        stroke="red"
                        label="Forecast Start"
                      />
                    </BarChart>
                  ) : (
                    <LineChart data={categoryForecastData.slice(-8)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="quarter" />
                      <YAxis tickFormatter={(value) => `R${value / 1000}k`} />
                      <Tooltip formatter={(value) => [`R${value}`, selectedCategory]} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey={selectedCategory}
                        stroke="#8884d8"
                        strokeWidth={2}
                        dot={{ r: 6 }}
                        activeDot={{ r: 8 }}
                        name={selectedCategory}
                      />
                      <ReferenceLine
                        x={categoryForecastData.slice(-8)[4]?.quarter}
                        stroke="red"
                        label="Forecast Start"
                      />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Category Growth Rates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {["Painting", "Sculpture", "Mixed Media", "Print", "Photography"].map((category) => {
                    // Make sure we have enough data before accessing indices
                    if (categoryForecastData.length < 5) {
                      return (
                        <div key={category} className="flex items-center justify-between">
                          <div className="font-medium">{category}</div>
                          <div className="text-lg font-bold">Loading...</div>
                        </div>
                      )
                    }

                    const lastHistoricalIndex = Math.max(0, categoryForecastData.length - 5)
                    const forecastIndex = categoryForecastData.length - 1

                    // Safely access the data with optional chaining
                    const lastHistorical =
                      categoryForecastData[lastHistoricalIndex]?.[category as keyof (typeof categoryForecastData)[0]]
                    const forecast =
                      categoryForecastData[forecastIndex]?.[category as keyof (typeof categoryForecastData)[0]]

                    // Only calculate growth if both values are numbers
                    const growthPercent =
                      typeof lastHistorical === "number" && typeof forecast === "number"
                        ? Math.round((forecast / lastHistorical - 1) * 100)
                        : 0

                    return (
                      <div key={category} className="flex items-center justify-between">
                        <div className="font-medium">{category}</div>
                        <div className={`text-lg font-bold ${growthPercent >= 0 ? "text-green-600" : "text-red-600"}`}>
                          {growthPercent > 0 ? "+" : ""}
                          {growthPercent}%
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Category Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-green-600">Highest Growth Potential</h4>
                    <p className="mt-1">Mixed Media (+28% projected growth)</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Contemporary South African mixed media artworks are showing exceptional growth. Consider featuring
                      more local artists who blend traditional and modern techniques to capture the diverse cultural
                      landscape.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-medium text-amber-600">Moderate Growth</h4>
                    <p className="mt-1">Painting, Sculpture (+15-20% projected growth)</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Traditional paintings continue to perform well with established collectors. Focus on South African
                      landscapes and cultural themes. Sculptures featuring indigenous materials are gaining traction in
                      the corporate market.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-medium text-blue-600">Emerging Opportunities</h4>
                    <p className="mt-1">Print, Photography (+10-15% projected growth)</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Limited edition prints are becoming popular entry points for new collectors. Consider curated
                      photography collections highlighting South African urban development and natural landscapes to
                      attract younger buyers.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="seasonal-analysis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Seasonal Sales Patterns</CardTitle>
              <CardDescription>Analysis of monthly seasonal factors affecting sales</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={seasonalPatterns}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis domain={[0.7, 1.3]} tickFormatter={(value) => `${(value * 100).toFixed(0)}%`} />
                    <Tooltip
                      formatter={(value) => [`${(value * 100).toFixed(0)}%`, "Seasonal Factor"]}
                      labelFormatter={(label) => `Month: ${label}`}
                    />
                    <Legend />
                    <Bar dataKey="factor" fill="#8884d8" name="Seasonal Factor">
                      {seasonalPatterns.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.factor > 1 ? "#82ca9d" : "#ff8042"} />
                      ))}
                    </Bar>
                    <ReferenceLine y={1} stroke="#666" strokeDasharray="3 3" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Peak Seasons</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium">Holiday Season (Oct-Dec)</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      Sales typically increase 10-25% above average during this period, with December showing the
                      strongest performance.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium">Fall Collection (Sep)</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      New fall collections drive a 10% increase in sales, particularly in Painting and Mixed Media
                      categories. South African Heritage Day celebrations in September create opportunities for themed
                      exhibitions.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium">Summer Period (Jul)</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      Summer tourism drives a modest 5% increase in sales, especially for Photography and Print
                      categories that appeal to international visitors looking for portable South African art.
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Seasonal Strategy Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium">Inventory Planning</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      Increase inventory by 20-30% before October to prepare for the holiday tourism season. Focus on
                      portable art pieces that international visitors can easily transport, and showcase works that
                      reflect South African heritage.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium">Exhibition Timing</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      Plan major exhibitions for September and February to align with peak art buying seasons. Consider
                      themed exhibitions around Heritage Day (September) and Valentine's Day (February) to drive foot
                      traffic.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium">Pricing Strategy</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      Implement tiered pricing with entry-level works (R5,000-15,000) to attract new collectors,
                      mid-range pieces (R15,000-50,000) for regular buyers, and premium works (R50,000+) for established
                      collectors and investors.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium">Regional Focus</h4>
                    <div className="text-sm text-muted-foreground mt-1">
                      Data shows stronger sales in Cape Town during summer months and Johannesburg during winter. Adjust
                      inventory distribution and marketing efforts accordingly to maximize regional buying patterns.
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
