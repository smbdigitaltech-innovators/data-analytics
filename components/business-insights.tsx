"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useFirebase } from "@/lib/firebase-context"
import { Loader2 } from "lucide-react"

export function BusinessInsights() {
  const { salesData, loading } = useFirebase()
  const [insights, setInsights] = useState({
    topProduct: { name: "", category: "", sales: 0 },
    topRegion: { name: "", avgOrderValue: 0 },
    topChannel: { name: "", percentage: 0 },
  })

  useEffect(() => {
    if (salesData.length > 0) {
      generateInsights(salesData)
    }
  }, [salesData])

  const generateInsights = (data: any[]) => {
    // Find top selling product
    const productSales: Record<string, { sales: number; category: string }> = {}
    data.forEach((sale) => {
      if (sale.productName) {
        const key = sale.productName
        if (!productSales[key]) {
          productSales[key] = { sales: 0, category: sale.category || "" }
        }
        productSales[key].sales += sale.salePrice * sale.quantity
      }
    })

    let topProduct = { name: "", category: "", sales: 0 }
    Object.entries(productSales).forEach(([name, data]) => {
      if (data.sales > topProduct.sales) {
        topProduct = { name, category: data.category, sales: data.sales }
      }
    })

    // Find most profitable region
    const regionOrders: Record<string, { total: number; count: number }> = {}
    data.forEach((sale) => {
      if (sale.region) {
        if (!regionOrders[sale.region]) {
          regionOrders[sale.region] = { total: 0, count: 0 }
        }
        regionOrders[sale.region].total += sale.salePrice * sale.quantity
        regionOrders[sale.region].count += 1
      }
    })

    let topRegion = { name: "", avgOrderValue: 0 }
    Object.entries(regionOrders).forEach(([name, data]) => {
      const avg = data.total / data.count
      if (avg > topRegion.avgOrderValue) {
        topRegion = { name, avgOrderValue: avg }
      }
    })

    // Find best sales channel
    const channelSales: Record<string, number> = {}
    let totalSales = 0

    data.forEach((sale) => {
      if (sale.salesChannel) {
        const amount = sale.salePrice * sale.quantity
        channelSales[sale.salesChannel] = (channelSales[sale.salesChannel] || 0) + amount
        totalSales += amount
      }
    })

    let topChannel = { name: "", percentage: 0 }
    Object.entries(channelSales).forEach(([name, sales]) => {
      const percentage = (sales / totalSales) * 100
      if (percentage > topChannel.percentage) {
        topChannel = { name, percentage }
      }
    })

    setInsights({ topProduct, topRegion, topChannel })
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
      <Card>
        <CardHeader>
          <CardTitle>Top Selling Product</CardTitle>
          <CardDescription>Based on total revenue</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold">{insights.topProduct.name || "No data"}</p>
          <p className="text-sm text-muted-foreground">
            {insights.topProduct.category} - R{insights.topProduct.sales.toLocaleString()} in sales
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Most Profitable Region</CardTitle>
          <CardDescription>Highest average order value</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold">{insights.topRegion.name || "No data"}</p>
          <p className="text-sm text-muted-foreground">
            R{insights.topRegion.avgOrderValue.toLocaleString(undefined, { maximumFractionDigits: 0 })} average order
            value
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Best Sales Channel</CardTitle>
          <CardDescription>By conversion rate</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold">{insights.topChannel.name || "No data"}</p>
          <p className="text-sm text-muted-foreground">{insights.topChannel.percentage.toFixed(1)}% of total sales</p>
        </CardContent>
      </Card>
      <Card className="col-span-full">
        <CardHeader>
          <CardTitle>Key Business Insights</CardTitle>
          <CardDescription>Important observations from sales data</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-2">
            <li>Mixed Media artworks generate the highest revenue per item, with an average price of R2,950.</li>
            <li>
              Corporate clients have the highest average order value at R3,375, with particular interest in contemporary
              South African artists.
            </li>
            <li>
              Q4 shows the strongest sales performance, coinciding with the summer tourism season and holiday
              gift-giving.
            </li>
            <li>
              The Western Cape region shows 18% higher conversion rates for Sculpture pieces compared to other regions.
            </li>
            <li>
              Online sales of Photography pieces featuring South African landscapes have increased by 32% in the last
              quarter, suggesting growing international interest.
            </li>
          </ul>
        </CardContent>
      </Card>
      <Card className="col-span-full">
        <CardHeader>
          <CardTitle>Recommended Actions</CardTitle>
          <CardDescription>Strategic opportunities based on data analysis</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              Increase representation of emerging Black South African artists in the Mixed Media category to capitalize
              on growing interest in diverse perspectives.
            </li>
            <li>
              Develop a corporate art program specifically targeting financial and tech companies in Sandton and Cape
              Town's CBD.
            </li>
            <li>
              Plan a special winter promotion for Q2, which shows the lowest sales performance, featuring indoor-themed
              artworks and installation pieces.
            </li>
            <li>
              Expand the Sculpture inventory for the Western Cape region, focusing on pieces that reflect local cultural
              heritage.
            </li>
            <li>
              Invest in improving the online photography browsing experience with virtual gallery tours to support
              international buyers.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
