"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SalesOverview } from "@/components/sales-overview"
import { SalesPerformance } from "@/components/sales-performance"
import { BusinessInsights } from "@/components/business-insights"
import { ProductAnalysis } from "@/components/product-analysis"
import { DataManagement } from "@/components/data-management"
import { SalesForecasting } from "@/components/sales-forecasting"
import { CustomerSegmentAnalysis } from "@/components/customer-segment-analysis"
import { Header } from "@/components/header"
import { useAuth } from "@/lib/auth-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Shield, Lock, Info } from "lucide-react"

export default function Dashboard() {
  const { user, userProfile, loading, isAdmin } = useAuth()

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Art Sales Analytics Dashboard</h1>
          <p className="text-muted-foreground mt-1">Comprehensive analytics and insights for your art sales business</p>
        </div>

        {!user && (
          <Alert className="mb-6">
            <Info className="h-4 w-4" />
            <AlertTitle>Guest Mode</AlertTitle>
            <AlertDescription>
              You're viewing in guest mode. Sign in to access data management and admin features.
            </AlertDescription>
          </Alert>
        )}

        {user && userProfile && !isAdmin && (
          <Alert className="mb-6">
            <Shield className="h-4 w-4" />
            <AlertTitle>Limited Access</AlertTitle>
            <AlertDescription>
              You are signed in as a general user. Data management features are restricted to administrators.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="sales-overview" className="space-y-4">
          <TabsList className="flex flex-wrap">
            <TabsTrigger value="sales-overview">Sales Overview</TabsTrigger>
            <TabsTrigger value="sales-performance">Sales Performance</TabsTrigger>
            <TabsTrigger value="business-insights">Business Insights</TabsTrigger>
            <TabsTrigger value="product-analysis">Product Analysis</TabsTrigger>
            <TabsTrigger value="customer-segments">Customer Segments</TabsTrigger>
            <TabsTrigger value="sales-forecasting">Sales Forecasting</TabsTrigger>
            {isAdmin ? (
              <TabsTrigger value="data-management">Data Management</TabsTrigger>
            ) : (
              <TabsTrigger value="data-management" disabled className="relative opacity-50 cursor-not-allowed">
                <Lock className="h-3 w-3 mr-1" />
                Data Management
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="sales-overview">
            <SalesOverview />
          </TabsContent>
          <TabsContent value="sales-performance">
            <SalesPerformance />
          </TabsContent>
          <TabsContent value="business-insights">
            <BusinessInsights />
          </TabsContent>
          <TabsContent value="product-analysis">
            <ProductAnalysis />
          </TabsContent>
          <TabsContent value="customer-segments">
            <CustomerSegmentAnalysis />
          </TabsContent>
          <TabsContent value="sales-forecasting">
            <SalesForecasting />
          </TabsContent>
          {isAdmin && (
            <TabsContent value="data-management">
              <DataManagement />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  )
}
