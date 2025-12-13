"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, AlertCircle } from "lucide-react"
import { ProgressTracker } from "@/components/progress-tracker"
import { progressService, type ProgressData } from "@/lib/progress-service"
import Link from "next/link"

export default function ProgressPage() {
  const searchParams = useSearchParams()
  const childId = searchParams.get("childId")

  const [progressData, setProgressData] = useState<ProgressData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (childId) {
      loadProgress()
    }
  }, [childId])

  const loadProgress = async () => {
    if (!childId) return
    try {
      setLoading(true)
      setError(null)
      const data = await progressService.getProgressData(childId)
      if (data) {
        setProgressData(data)
      } else {
        setError("Failed to load progress data")
      }
    } catch (err) {
      console.error("Error loading progress:", err)
      setError("An error occurred while loading progress")
    } finally {
      setLoading(false)
    }
  }

  if (!childId) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <Card className="p-8 text-center">
          <AlertCircle className="w-12 h-12 text-yellow-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">No Child Selected</h2>
          <p className="text-slate-600 mt-2">Please select a child to view progress data.</p>
          <Link href="/caretaker/dashboard">
            <Button className="mt-4">Go to Dashboard</Button>
          </Link>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <Card className="p-8">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 text-red-600 mt-0.5" />
            <div className="flex-1">
              <h2 className="text-lg font-bold text-slate-900">Error Loading Progress</h2>
              <p className="text-slate-600 mt-2">{error}</p>
              <Button className="mt-4" onClick={loadProgress}>
                Try Again
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold text-slate-900">Assessment Progress</h1>
          <Link href="/caretaker/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>
        <p className="text-slate-600">Track your child's assessment history and progress over time</p>
      </div>

      {progressData && (
        <ProgressTracker 
          progressData={progressData} 
          childId={childId}
          childName="Your Child"
        />
      )}
    </div>
  )
}
