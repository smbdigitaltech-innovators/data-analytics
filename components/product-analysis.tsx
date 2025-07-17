"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend, Cell } from "recharts"
import { useFirebase } from "@/lib/firebase-context"
import { Loader2 } from "lucide-react"

export function ProductAnalysis() {
  const { salesData, loading } = useFirebase()
  const [categoryData, setCategoryData] = useState<any[]>([])
  const [productData, setProductData] = useState<any[]>([])
  const [pricingData, setPricingData] = useState<any[]>([])

  const COLORS = ["#8884d8", "#83a6ed", "#8dd1e1", "#82ca9d", "#a4de6c"]

  useEffect(() => {
    if (salesData.length > 0) {
      processCategoryData(salesData)
      processProductData(salesData)
      processPricingData(salesData)
    }
  }, [salesData])

  const processCategoryData = (data: any[]) => {
    const categories: Record<string, { revenue: number; quantity: number }> = {}

    data.forEach((sale) => {
      if (sale.category) {
        if (!categories[sale.category]) {
          categories[sale.category] = { revenue: 0, quantity: 0 }
        }
        categories[sale.category].revenue += sale.salePrice * sale.quantity
        categories[sale.category].quantity += sale.quantity
      }
    })

    const result = Object.entries(categories).map(([name, data]) => ({
      name,
      revenue: data.revenue,
      quantity: data.quantity,
    }))

    setCategoryData(result)
  }

  const processProductData = (data: any[]) => {
    const products: Record<string, { revenue: number; category: string }> = {}

    data.forEach((sale) => {
      if (sale.productName) {
        if (!products[sale.productName]) {
          products[sale.productName] = { revenue: 0, category: sale.category || "" }
        }
        products[sale.productName].revenue += sale.salePrice * sale.quantity
      }
    })

    // Get top 5 products by revenue
    const result = Object.entries(products)
      .map(([name, data]) => ({
        name,
        revenue: data.revenue,
        category: data.category,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)

    setProductData(result)
  }

  const processPricingData = (data: any[]) => {
    const categories: Record<string, { total: number; count: number }> = {}

    data.forEach((sale) => {
      if (sale.category) {
        if (!categories[sale.category]) {
          categories[sale.category] = { total: 0, count: 0 }
        }
        categories[sale.category].total += sale.salePrice
        categories[sale.category].count += 1
      }
    })

    const result = Object.entries(categories).map(([name, data]) => ({
      name,
      avgPrice: Math.round(data.total / data.count),
    }))

    setPricingData(result)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Product Category Performance</CardTitle>
          <CardDescription>Revenue by art category</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={categoryData} layout="vertical">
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
                width={100}
              />
              <Tooltip formatter={(value) => [`R${value}`, "Revenue"]} />
              <Bar dataKey="revenue" fill="#8884d8" radius={[0, 4, 4, 0]}>
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Products</CardTitle>
          <CardDescription>By total revenue</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={productData}>
              <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#888888"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `R${value / 1000}k`}
              />
              <Tooltip formatter={(value) => [`R${value}`, "Revenue"]} />
              <Legend />
              <Bar dataKey="revenue" fill="#f97316" radius={[4, 4, 0, 0]}>
                {productData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Product Pricing Analysis</CardTitle>
          <CardDescription>Average price by category</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {pricingData.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full bg-[${COLORS[index % COLORS.length]}] mr-2`}></div>
                  <span>{item.name}</span>
                </div>
                <span className="font-medium">R{item.avgPrice.toLocaleString()} avg. price</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Inventory Recommendations</CardTitle>
          <CardDescription>Based on sales velocity and margin</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="font-semibold">Increase inventory:</span> "Layered Emotions" series by Thandi Ntuli
              (Mixed Media), "Stone Serenity" collection by Johan van der Merwe (Sculpture)
            </li>
            <li>
              <span className="font-semibold">Maintain inventory:</span> "City Vibes" urban landscapes by Sipho Mabona
              (Print), "Desert Mirage" Karoo series by Emma Johnson (Photography)
            </li>
            <li>
              <span className="font-semibold">Consider promotions:</span> "Bronze Warrior" traditional sculptures by
              Michael Mokoena, "Abstract Forms" limited edition prints by Lisa van Wyk
            </li>
            <li>
              <span className="font-semibold">Review pricing:</span> "Mountain Peaks" Drakensberg photography series,
              "Urban Dreams" township art collection
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
