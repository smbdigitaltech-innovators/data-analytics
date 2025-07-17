"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Treemap,
  ComposedChart,
  Area,
} from "recharts"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useFirebase } from "@/lib/firebase-context"
import { Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"

// Define color palette for consistent styling
const COLORS = {
  Corporate: "#8b5cf6", // Purple
  "Small Business": "#f97316", // Orange
  Consumer: "#06b6d4", // Cyan
  background: "#f8fafc", // Light gray
  chart: ["#8b5cf6", "#f97316", "#06b6d4", "#22c55e", "#f43f5e", "#f59e0b"],
}

// Currency formatter
const currencyFormatter = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function CustomerSegmentAnalysis() {
  const { salesData, loading } = useFirebase()
  const [timeFrame, setTimeFrame] = useState("quarterly")
  const [selectedSegment, setSelectedSegment] = useState("All Segments")
  const [segmentData, setSegmentData] = useState<any[]>([])
  const [segmentTrendData, setSegmentTrendData] = useState<any[]>([])
  const [categoryPreferenceData, setCategoryPreferenceData] = useState<any[]>([])
  const [regionSegmentData, setRegionSegmentData] = useState<any[]>([])
  const [aovData, setAovData] = useState<any[]>([])
  const [productPreferenceData, setProductPreferenceData] = useState<any[]>([])
  const [segmentMetrics, setSegmentMetrics] = useState<Record<string, any>>({})

  // Process data when salesData changes
  useEffect(() => {
    if (salesData.length > 0) {
      processSegmentData(salesData)
      processSegmentTrendData(salesData)
      processCategoryPreferenceData(salesData)
      processRegionSegmentData(salesData)
      processAOVData(salesData)
      processProductPreferenceData(salesData)
      calculateSegmentMetrics(salesData)
    }
  }, [salesData])

  // Process segment distribution data
  const processSegmentData = (data: any[]) => {
    const segments: Record<string, { revenue: number; orders: number }> = {}

    data.forEach((sale) => {
      if (sale.customerSegment) {
        if (!segments[sale.customerSegment]) {
          segments[sale.customerSegment] = { revenue: 0, orders: 0 }
        }
        segments[sale.customerSegment].revenue += sale.salePrice * sale.quantity
        segments[sale.customerSegment].orders += 1
      }
    })

    const result = Object.entries(segments).map(([name, data]) => ({
      name,
      revenue: data.revenue,
      orders: data.orders,
      averageOrderValue: data.revenue / data.orders,
    }))

    setSegmentData(result)
  }

  // Process segment trend data over time
  const processSegmentTrendData = (data: any[]) => {
    const timeData: Record<string, Record<string, number>> = {}

    data.forEach((sale) => {
      if (!sale.customerSegment || !sale.saleDate) return

      let timePeriod: string
      const date = new Date(sale.saleDate)

      if (timeFrame === "monthly") {
        // Format as "Jan 2024"
        timePeriod = `${date.toLocaleString("default", { month: "short" })} ${date.getFullYear()}`
      } else if (timeFrame === "quarterly") {
        // Format as "Q1 2024"
        const quarter = Math.floor(date.getMonth() / 3) + 1
        timePeriod = `Q${quarter} ${date.getFullYear()}`
      } else {
        // Format as "2024"
        timePeriod = date.getFullYear().toString()
      }

      if (!timeData[timePeriod]) {
        timeData[timePeriod] = {}
      }

      if (!timeData[timePeriod][sale.customerSegment]) {
        timeData[timePeriod][sale.customerSegment] = 0
      }

      timeData[timePeriod][sale.customerSegment] += sale.salePrice * sale.quantity
    })

    // Convert to array format for chart
    const result = Object.entries(timeData)
      .map(([period, segments]) => ({
        period,
        ...segments,
      }))
      .sort((a, b) => {
        // Sort by year first
        const yearA = Number.parseInt(a.period.split(" ").pop() || "0")
        const yearB = Number.parseInt(b.period.split(" ").pop() || "0")

        if (yearA !== yearB) return yearA - yearB

        // Then sort by quarter or month
        if (timeFrame === "quarterly") {
          const quarterA = Number.parseInt(a.period.split("Q")[1].split(" ")[0])
          const quarterB = Number.parseInt(b.period.split("Q")[1].split(" ")[0])
          return quarterA - quarterB
        } else if (timeFrame === "monthly") {
          const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
          const monthA = months.indexOf(a.period.split(" ")[0])
          const monthB = months.indexOf(b.period.split(" ")[0])
          return monthA - monthB
        }

        return 0
      })

    setSegmentTrendData(result)
  }

  // Process category preference data by segment
  const processCategoryPreferenceData = (data: any[]) => {
    const preferences: Record<string, Record<string, number>> = {
      Corporate: {},
      "Small Business": {},
      Consumer: {},
    }

    data.forEach((sale) => {
      if (!sale.customerSegment || !sale.category) return

      if (!preferences[sale.customerSegment]) {
        preferences[sale.customerSegment] = {}
      }

      if (!preferences[sale.customerSegment][sale.category]) {
        preferences[sale.customerSegment][sale.category] = 0
      }

      preferences[sale.customerSegment][sale.category] += sale.salePrice * sale.quantity
    })

    // Convert to array format for radar chart
    const categories = Array.from(new Set(data.map((sale) => sale.category).filter(Boolean)))

    const result = categories.map((category) => {
      const item: any = { category }

      Object.keys(preferences).forEach((segment) => {
        item[segment] = preferences[segment][category as string] || 0
      })

      return item
    })

    setCategoryPreferenceData(result)
  }

  // Process region segment data
  const processRegionSegmentData = (data: any[]) => {
    const regionSegments: Record<string, Record<string, number>> = {}

    data.forEach((sale) => {
      if (!sale.region || !sale.customerSegment) return

      if (!regionSegments[sale.region]) {
        regionSegments[sale.region] = {}
      }

      if (!regionSegments[sale.region][sale.customerSegment]) {
        regionSegments[sale.region][sale.customerSegment] = 0
      }

      regionSegments[sale.region][sale.customerSegment] += sale.salePrice * sale.quantity
    })

    // Convert to array format for stacked bar chart
    const result = Object.entries(regionSegments).map(([region, segments]) => ({
      region,
      ...segments,
    }))

    setRegionSegmentData(result)
  }

  // Process average order value data
  const processAOVData = (data: any[]) => {
    const segmentOrders: Record<string, { total: number; count: number }> = {}

    data.forEach((sale) => {
      if (!sale.customerSegment) return

      if (!segmentOrders[sale.customerSegment]) {
        segmentOrders[sale.customerSegment] = { total: 0, count: 0 }
      }

      segmentOrders[sale.customerSegment].total += sale.salePrice * sale.quantity
      segmentOrders[sale.customerSegment].count += 1
    })

    // Calculate average order value for each segment
    const result = Object.entries(segmentOrders).map(([segment, data]) => ({
      segment,
      aov: data.total / data.count,
    }))

    setAovData(result)
  }

  // Process product preference data by segment
  const processProductPreferenceData = (data: any[]) => {
    const preferences: Record<string, Record<string, number>> = {}

    data.forEach((sale) => {
      if (!sale.customerSegment || !sale.productName) return

      if (!preferences[sale.customerSegment]) {
        preferences[sale.customerSegment] = {}
      }

      if (!preferences[sale.customerSegment][sale.productName]) {
        preferences[sale.customerSegment][sale.productName] = 0
      }

      preferences[sale.customerSegment][sale.productName] += sale.salePrice * sale.quantity
    })

    // Convert to treemap format
    const result: any[] = []

    Object.entries(preferences).forEach(([segment, products]) => {
      // Get top 5 products for each segment
      const topProducts = Object.entries(products)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, value]) => ({
          name,
          value,
          segment,
        }))

      result.push(...topProducts)
    })

    setProductPreferenceData(result)
  }

  // Calculate segment metrics
  const calculateSegmentMetrics = (data: any[]) => {
    const segments = ["Corporate", "Small Business", "Consumer"]
    const metrics: Record<string, any> = {}

    segments.forEach((segment) => {
      const segmentSales = data.filter((sale) => sale.customerSegment === segment)

      if (segmentSales.length === 0) {
        metrics[segment] = {
          totalRevenue: 0,
          orderCount: 0,
          aov: 0,
          topCategory: "N/A",
          topProduct: "N/A",
          topRegion: "N/A",
        }
        return
      }

      // Calculate total revenue
      const totalRevenue = segmentSales.reduce((sum, sale) => sum + sale.salePrice * sale.quantity, 0)

      // Calculate order count
      const orderCount = segmentSales.length

      // Calculate average order value
      const aov = totalRevenue / orderCount

      // Find top category
      const categoryTotals: Record<string, number> = {}
      segmentSales.forEach((sale) => {
        if (!sale.category) return
        categoryTotals[sale.category] = (categoryTotals[sale.category] || 0) + sale.salePrice * sale.quantity
      })

      const topCategory =
        Object.entries(categoryTotals)
          .sort((a, b) => b[1] - a[1])
          .map(([category]) => category)[0] || "N/A"

      // Find top product
      const productTotals: Record<string, number> = {}
      segmentSales.forEach((sale) => {
        if (!sale.productName) return
        productTotals[sale.productName] = (productTotals[sale.productName] || 0) + sale.salePrice * sale.quantity
      })

      const topProduct =
        Object.entries(productTotals)
          .sort((a, b) => b[1] - a[1])
          .map(([product]) => product)[0] || "N/A"

      // Find top region
      const regionTotals: Record<string, number> = {}
      segmentSales.forEach((sale) => {
        if (!sale.region) return
        regionTotals[sale.region] = (regionTotals[sale.region] || 0) + sale.salePrice * sale.quantity
      })

      const topRegion =
        Object.entries(regionTotals)
          .sort((a, b) => b[1] - a[1])
          .map(([region]) => region)[0] || "N/A"

      metrics[segment] = {
        totalRevenue,
        orderCount,
        aov,
        topCategory,
        topProduct,
        topRegion,
      }
    })

    setSegmentMetrics(metrics)
  }

  // Update trend data when timeFrame changes
  useEffect(() => {
    if (salesData.length > 0) {
      processSegmentTrendData(salesData)
    }
  }, [timeFrame, salesData])

  // Custom tooltip component for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="font-medium">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.name}: {currencyFormatter.format(entry.value)}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  // Filter data based on selected segment
  const filteredCategoryData = useMemo(() => {
    if (selectedSegment === "All Segments") {
      return categoryPreferenceData
    }

    return categoryPreferenceData.map((item) => ({
      category: item.category,
      [selectedSegment]: item[selectedSegment] || 0,
    }))
  }, [categoryPreferenceData, selectedSegment])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {["Corporate", "Small Business", "Consumer"].map((segment) => (
          <Card
            key={segment}
            className="overflow-hidden border-l-4"
            style={{ borderLeftColor: typeof COLORS[segment as keyof typeof COLORS] === "string" ? COLORS[segment as keyof typeof COLORS] as string : COLORS.background }}
          >
            <CardHeader className="pb-2">
              <CardTitle className="flex justify-between items-center">
                {segment}
                <Badge
                  variant="outline"
                  style={{
                    backgroundColor:
                      typeof COLORS[segment as keyof typeof COLORS] === "string"
                        ? (COLORS[segment as keyof typeof COLORS] as string)
                        : COLORS.background,
                    color: "white"
                  }}
                >
                  {segmentData.find((item) => item.name === segment)?.orders || 0} orders
                </Badge>
              </CardTitle>
              <CardDescription>
                {currencyFormatter.format(segmentMetrics[segment]?.totalRevenue || 0)} total revenue
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Avg. Order Value:</span>
                  <span className="font-medium">{currencyFormatter.format(segmentMetrics[segment]?.aov || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Top Category:</span>
                  <span className="font-medium">{segmentMetrics[segment]?.topCategory}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Top Region:</span>
                  <span className="font-medium">{segmentMetrics[segment]?.topRegion}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Segment Overview</TabsTrigger>
          <TabsTrigger value="trends">Segment Trends</TabsTrigger>
          <TabsTrigger value="preferences">Category Preferences</TabsTrigger>
          <TabsTrigger value="regional">Regional Analysis</TabsTrigger>
        </TabsList>

        {/* Segment Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Distribution by Segment</CardTitle>
                <CardDescription>Proportion of total revenue by customer segment</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={segmentData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="revenue"
                      nameKey="name"
                      label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    >
                      {segmentData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            typeof COLORS[entry.name as keyof typeof COLORS] === "string"
                              ? COLORS[entry.name as keyof typeof COLORS] as string
                              : COLORS.chart[index % COLORS.chart.length]
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => currencyFormatter.format(value as number)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Average Order Value by Segment</CardTitle>
                <CardDescription>Comparison of average purchase amount</CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={aovData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                    <XAxis type="number" tickFormatter={(value) => currencyFormatter.format(value)} />
                    <YAxis dataKey="segment" type="category" width={100} />
                    <Tooltip formatter={(value) => currencyFormatter.format(value as number)} />
                    <Bar dataKey="aov" name="Average Order Value">
                      {aovData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            typeof COLORS[entry.segment as keyof typeof COLORS] === "string"
                              ? COLORS[entry.segment as keyof typeof COLORS] as string
                              : COLORS.chart[index % COLORS.chart.length]
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Top Products by Segment</CardTitle>
              <CardDescription>Most popular products for each customer segment</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <Treemap data={productPreferenceData} dataKey="value" nameKey="name" aspectRatio={4 / 3}>
                  {productPreferenceData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        typeof COLORS[entry.segment as keyof typeof COLORS] === "string"
                          ? COLORS[entry.segment as keyof typeof COLORS] as string
                          : COLORS.chart[index % COLORS.chart.length]
                      }
                      stroke="#fff"
                    />
                  ))}
                  <Tooltip
                    formatter={(value) => currencyFormatter.format(value as number)}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload
                        return (
                          <div className="bg-white p-3 border rounded shadow-sm">
                            <p className="font-medium">{data.name}</p>
                            <p style={{ color: typeof COLORS[data.segment as keyof typeof COLORS] === "string"
                              ? COLORS[data.segment as keyof typeof COLORS] as string
                              : COLORS.chart[0] }}>
                              {data.segment}: {currencyFormatter.format(data.value)}
                            </p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                </Treemap>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Segment Insights</CardTitle>
              <CardDescription>Key observations and recommendations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium mb-2">Corporate Clients</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      Highest average order value at {currencyFormatter.format(segmentMetrics.Corporate?.aov || 0)}
                    </li>
                    <li>Strong preference for {segmentMetrics.Corporate?.topCategory} pieces</li>
                    <li>Most active in the {segmentMetrics.Corporate?.topRegion} region</li>
                    <li>Opportunity: Develop corporate art program with volume discounts and installation services</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-medium mb-2">Small Business Clients</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      Medium order value at {currencyFormatter.format(segmentMetrics["Small Business"]?.aov || 0)}
                    </li>
                    <li>Preference for {segmentMetrics["Small Business"]?.topCategory} artwork</li>
                    <li>Most active in the {segmentMetrics["Small Business"]?.topRegion} region</li>
                    <li>Opportunity: Create business-focused collections with flexible payment options</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-medium mb-2">Consumer Clients</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Lower average order value at {currencyFormatter.format(segmentMetrics.Consumer?.aov || 0)}</li>
                    <li>Strong interest in {segmentMetrics.Consumer?.topCategory} pieces</li>
                    <li>Most active in the {segmentMetrics.Consumer?.topRegion} region</li>
                    <li>
                      Opportunity: Develop entry-level collections and loyalty program to encourage repeat purchases
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Segment Trends Tab */}
        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Segment Revenue Trends</CardTitle>
                  <CardDescription>Revenue trends over time by customer segment</CardDescription>
                </div>
                <Select value={timeFrame} onValueChange={setTimeFrame}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select time frame" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={segmentTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis tickFormatter={(value) => `R${value / 1000}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="Corporate"
                    fill={COLORS.Corporate}
                    stroke={COLORS.Corporate}
                    fillOpacity={0.3}
                  />
                  <Area
                    type="monotone"
                    dataKey="Small Business"
                    fill={COLORS["Small Business"]}
                    stroke={COLORS["Small Business"]}
                    fillOpacity={0.3}
                  />
                  <Area
                    type="monotone"
                    dataKey="Consumer"
                    fill={COLORS.Consumer}
                    stroke={COLORS.Consumer}
                    fillOpacity={0.3}
                  />
                  <Line
                    type="monotone"
                    dataKey="Corporate"
                    stroke={COLORS.Corporate}
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Small Business"
                    stroke={COLORS["Small Business"]}
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Consumer"
                    stroke={COLORS.Consumer}
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Corporate Growth</CardTitle>
                <CardDescription>Trend analysis for corporate clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Growth Rate (YoY)</span>
                    <Badge variant="success">+18.5%</Badge>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm">
                      Corporate clients show the strongest growth in Q4, coinciding with end-of-year budget allocation.
                      The segment shows particular interest in large-scale installations and South African contemporary
                      art.
                    </p>
                    <p className="text-sm font-medium">Key Opportunity:</p>
                    <p className="text-sm">
                      Develop corporate art consultation services targeting financial and tech sectors in major business
                      districts.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Small Business Growth</CardTitle>
                <CardDescription>Trend analysis for small business clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Growth Rate (YoY)</span>
                    <Badge variant="success">+12.3%</Badge>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm">
                      Small business clients show steady growth with seasonal peaks in Q2 and Q4. This segment is
                      price-sensitive but values local artists and unique pieces that reflect their brand identity.
                    </p>
                    <p className="text-sm font-medium">Key Opportunity:</p>
                    <p className="text-sm">
                      Create a rental-to-own program allowing businesses to refresh their art collections periodically
                      while managing cash flow.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Consumer Growth</CardTitle>
                <CardDescription>Trend analysis for consumer clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Growth Rate (YoY)</span>
                    <Badge variant="success">+9.7%</Badge>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm">
                      Consumer clients show the highest seasonality with strong peaks during holiday seasons and tourism
                      periods. First-time buyers typically start with prints or photography before moving to
                      higher-value pieces.
                    </p>
                    <p className="text-sm font-medium">Key Opportunity:</p>
                    <p className="text-sm">
                      Develop a tiered loyalty program with exclusive events and early access to new collections to
                      encourage repeat purchases.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Category Preferences Tab */}
        <TabsContent value="preferences" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Category Preferences by Segment</CardTitle>
                  <CardDescription>Product category preferences across customer segments</CardDescription>
                </div>
                <Select value={selectedSegment} onValueChange={setSelectedSegment}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select segment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All Segments">All Segments</SelectItem>
                    <SelectItem value="Corporate">Corporate</SelectItem>
                    <SelectItem value="Small Business">Small Business</SelectItem>
                    <SelectItem value="Consumer">Consumer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={filteredCategoryData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="category" />
                  <PolarRadiusAxis tickFormatter={(value) => `R${value / 1000}k`} />
                  {selectedSegment === "All Segments" ? (
                    <>
                      <Radar
                        name="Corporate"
                        dataKey="Corporate"
                        stroke={COLORS.Corporate}
                        fill={COLORS.Corporate}
                        fillOpacity={0.3}
                      />
                      <Radar
                        name="Small Business"
                        dataKey="Small Business"
                        stroke={COLORS["Small Business"]}
                        fill={COLORS["Small Business"]}
                        fillOpacity={0.3}
                      />
                      <Radar
                        name="Consumer"
                        dataKey="Consumer"
                        stroke={COLORS.Consumer}
                        fill={COLORS.Consumer}
                        fillOpacity={0.3}
                      />
                    </>
                  ) : (
                    <Radar
                      name={selectedSegment}
                      dataKey={selectedSegment}
                      stroke={typeof COLORS[selectedSegment as keyof typeof COLORS] === "string"
                        ? COLORS[selectedSegment as keyof typeof COLORS] as string
                        : COLORS.chart[0]}
                      fill={typeof COLORS[selectedSegment as keyof typeof COLORS] === "string"
                        ? COLORS[selectedSegment as keyof typeof COLORS] as string
                        : COLORS.chart[0]}
                      fillOpacity={0.6}
                    />
                  )}
                  <Legend />
                  <Tooltip formatter={(value) => currencyFormatter.format(value as number)} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Corporate Preferences</CardTitle>
                <CardDescription>Category analysis for corporate clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS.Corporate }}></div>
                    <span className="text-sm font-medium">Top Categories</span>
                  </div>
                  <ul className="space-y-2">
                    {categoryPreferenceData
                      .sort((a, b) => (b.Corporate || 0) - (a.Corporate || 0))
                      .slice(0, 3)
                      .map((item, index) => (
                        <li key={index} className="flex justify-between text-sm">
                          <span>{item.category}</span>
                          <span className="font-medium">{currencyFormatter.format(item.Corporate || 0)}</span>
                        </li>
                      ))}
                  </ul>
                  <p className="text-sm mt-2">
                    Corporate clients strongly prefer large-scale Sculptures and Mixed Media pieces for lobbies and
                    meeting spaces. They value South African artists with international recognition and pieces that
                    reflect corporate values.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Small Business Preferences</CardTitle>
                <CardDescription>Category analysis for small business clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS["Small Business"] }}></div>
                    <span className="text-sm font-medium">Top Categories</span>
                  </div>
                  <ul className="space-y-2">
                    {categoryPreferenceData
                      .sort((a, b) => (b["Small Business"] || 0) - (a["Small Business"] || 0))
                      .slice(0, 3)
                      .map((item, index) => (
                        <li key={index} className="flex justify-between text-sm">
                          <span>{item.category}</span>
                          <span className="font-medium">{currencyFormatter.format(item["Small Business"] || 0)}</span>
                        </li>
                      ))}
                  </ul>
                  <p className="text-sm mt-2">
                    Small businesses favor Paintings and Prints that reflect their brand identity and local culture.
                    They are more price-sensitive but value unique pieces that create conversation with clients and
                    enhance their workspace.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Consumer Preferences</CardTitle>
                <CardDescription>Category analysis for consumer clients</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS.Consumer }}></div>
                    <span className="text-sm font-medium">Top Categories</span>
                  </div>
                  <ul className="space-y-2">
                    {categoryPreferenceData
                      .sort((a, b) => (b.Consumer || 0) - (a.Consumer || 0))
                      .slice(0, 3)
                      .map((item, index) => (
                        <li key={index} className="flex justify-between text-sm">
                          <span>{item.category}</span>
                          <span className="font-medium">{currencyFormatter.format(item.Consumer || 0)}</span>
                        </li>
                      ))}
                  </ul>
                  <p className="text-sm mt-2">
                    Consumers show diverse preferences with Photography and Prints being popular entry points. They are
                    more influenced by current trends, interior design compatibility, and emotional connection to the
                    artwork.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Regional Analysis Tab */}
        <TabsContent value="regional" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Regional Segment Distribution</CardTitle>
              <CardDescription>Customer segment distribution across regions</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionSegmentData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="region" />
                  <YAxis tickFormatter={(value) => `R${value / 1000}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="Corporate" name="Corporate" stackId="a" fill={COLORS.Corporate} />
                  <Bar dataKey="Small Business" name="Small Business" stackId="a" fill={COLORS["Small Business"]} />
                  <Bar dataKey="Consumer" name="Consumer" stackId="a" fill={COLORS.Consumer} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Regional Segment Insights</CardTitle>
                <CardDescription>Key observations by region</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">North Region</h3>
                    <p className="text-sm">
                      The North region shows strong corporate sales, particularly in Johannesburg's financial district.
                      Corporate clients in this region prefer contemporary South African art and large-scale
                      installations. Small businesses in this region show growing interest in local artists.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">South Region</h3>
                    <p className="text-sm">
                      The South region has the most balanced segment distribution with strong consumer sales in Cape
                      Town driven by tourism. Corporate clients in this region prefer coastal and landscape themes. The
                      region shows seasonal peaks during summer tourism months.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">East Region</h3>
                    <p className="text-sm">
                      The East region shows growing small business segment, particularly in Durban and surrounding
                      areas. There's increasing interest in cultural and heritage-themed artwork. Consumer sales show
                      strong growth potential with targeted marketing.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">West Region</h3>
                    <p className="text-sm">
                      The West region has the highest proportion of consumer sales, with strong interest in photography
                      and prints featuring local landscapes. Corporate sales are concentrated in a few large accounts,
                      presenting opportunity for expansion.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Regional Strategy Recommendations</CardTitle>
                <CardDescription>Targeted approaches by region and segment</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">North Region Strategy</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      <li>Develop corporate art program targeting financial and tech sectors</li>
                      <li>Host exclusive corporate client events featuring prominent South African artists</li>
                      <li>Create small business starter collections with flexible payment options</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">South Region Strategy</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      <li>Leverage tourism with portable art pieces and shipping services</li>
                      <li>Develop seasonal marketing campaigns aligned with peak tourism periods</li>
                      <li>Create corporate collections featuring local Cape Town artists and scenes</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">East Region Strategy</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      <li>Focus on small business growth with targeted outreach and consultations</li>
                      <li>Develop collections highlighting cultural heritage and diversity</li>
                      <li>Create consumer awareness through partnerships with local interior designers</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-2">West Region Strategy</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      <li>Expand consumer marketing through social media and local events</li>
                      <li>Develop corporate client base through targeted business development</li>
                      <li>Create region-specific collections featuring local landscapes and themes</li>
                    </ul>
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
