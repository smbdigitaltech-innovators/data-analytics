"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell, Legend } from "recharts"
import { useFirebase } from "@/lib/firebase-context"
import { Loader2 } from "lucide-react"

export function SalesPerformance() {
  const { salesData, loading } = useFirebase()
  const [regionData, setRegionData] = useState<any[]>([])
  const [channelData, setChannelData] = useState<any[]>([])
  const [salesTrendData, setSalesTrendData] = useState<any[]>([])
  const [customerSegments, setCustomerSegments] = useState<any[]>([])

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"]
  const CHANNEL_COLORS = ["#8884d8", "#82ca9d"]

  useEffect(() => {
    if (salesData.length > 0) {
      // Process data for different visualizations
      processRegionData(salesData)
      processChannelData(salesData)
      processSalesTrendData(salesData)
      processCustomerSegments(salesData)
    }
  }, [salesData])

  const processRegionData = (data: any[]) => {
    const regions: Record<string, number> = {}

    data.forEach((sale) => {
      if (sale.region) {
        regions[sale.region] = (regions[sale.region] || 0) + sale.salePrice * sale.quantity
      }
    })

    const result = Object.entries(regions).map(([name, value]) => ({ name, value }))
    setRegionData(result)
  }

  const processChannelData = (data: any[]) => {
    const channels: Record<string, number> = {}

    data.forEach((sale) => {
      if (sale.salesChannel) {
        channels[sale.salesChannel] = (channels[sale.salesChannel] || 0) + sale.salePrice * sale.quantity
      }
    })

    const result = Object.entries(channels).map(([name, value]) => ({ name, value }))
    setChannelData(result)
  }

  const processSalesTrendData = (data: any[]) => {
    // This would typically be more complex with real data
    // For now, we'll use placeholder quarterly data
    const trendData = [
      { name: "Q1 2024", online: 112500, inStore: 98700 },
      { name: "Q2 2024", online: 124800, inStore: 105600 },
      { name: "Q3 2024", online: 118300, inStore: 112400 },
      { name: "Q4 2024", online: 132600, inStore: 119800 },
      { name: "Q1 2025", online: 138500, inStore: 124350 },
    ]

    setSalesTrendData(trendData)
  }

  const processCustomerSegments = (data: any[]) => {
    const segments: Record<string, number> = {}

    data.forEach((sale) => {
      if (sale.customerSegment) {
        segments[sale.customerSegment] = (segments[sale.customerSegment] || 0) + sale.salePrice * sale.quantity
      }
    })

    // Calculate total for percentages
    const total = Object.values(segments).reduce((sum: any, value: any) => sum + value, 0)

    const result = Object.entries(segments).map(([name, value]) => ({
      name,
      value,
      percentage: Math.round(((value as number) / total) * 100),
    }))

    setCustomerSegments(result)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Sales Trend by Channel</CardTitle>
          <CardDescription>Quarterly comparison of online vs in-store sales</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesTrendData}>
              <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#888888"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `R${value / 1000}k`}
              />
              <Tooltip formatter={(value) => [`R${value}`, "Sales"]} />
              <Legend />
              <Line type="monotone" dataKey="online" name="Online" stroke="#8884d8" activeDot={{ r: 8 }} />
              <Line type="monotone" dataKey="inStore" name="In-Store" stroke="#82ca9d" activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sales by Region</CardTitle>
          <CardDescription>Distribution across regions</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={regionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {regionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`R${value}`, "Sales"]} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sales by Channel</CardTitle>
          <CardDescription>Online vs In-Store</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={channelData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {channelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHANNEL_COLORS[index % CHANNEL_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`R${value}`, "Sales"]} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Customer Segments</CardTitle>
          <CardDescription>Revenue by customer type</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {customerSegments.map((segment, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div
                    className={`w-3 h-3 rounded-full bg-${index === 0 ? "green" : index === 1 ? "blue" : "purple"}-500 mr-2`}
                  ></div>
                  <span>{segment.name}</span>
                </div>
                <span className="font-medium">
                  R{segment.value.toLocaleString()} ({segment.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
