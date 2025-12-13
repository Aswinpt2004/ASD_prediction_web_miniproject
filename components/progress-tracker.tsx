import React from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TrendingDown, TrendingUp, Minus, Calendar, ArrowRight } from "lucide-react"
import { ProgressData, QuestionnaireProgress } from "@/lib/progress-service"
import Link from "next/link"

interface ProgressTrackerProps {
  progressData: ProgressData
  childId: string
  childName?: string
}

export function ProgressTracker({
  progressData,
  childId,
  childName = "Child"
}: ProgressTrackerProps) {
  const questionnaires = Object.values(progressData.byQuestionnaire)

  if (questionnaires.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-slate-600 mb-4">No assessment history yet.</p>
        <p className="text-sm text-slate-500">
          Complete your first questionnaire to see progress tracking data.
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="text-sm font-medium text-slate-600 mb-2">Total Assessments</div>
          <div className="text-3xl font-bold text-slate-900">{progressData.totalAttempts}</div>
          <div className="text-xs text-slate-500 mt-2">across all questionnaires</div>
        </Card>

        <Card className="p-6">
          <div className="text-sm font-medium text-slate-600 mb-2">Questionnaires</div>
          <div className="text-3xl font-bold text-slate-900">{questionnaires.length}</div>
          <div className="text-xs text-slate-500 mt-2">completed</div>
        </Card>

        <Card className="p-6">
          <div className="text-sm font-medium text-slate-600 mb-2">Latest Assessment</div>
          <div className="text-lg font-bold text-slate-900">
            {questionnaires[0]?.latestRisk || "N/A"}
          </div>
          <div className="text-xs text-slate-500 mt-2">risk level</div>
        </Card>
      </div>

      {/* Progress by Questionnaire */}
      <div className="space-y-4">
        {questionnaires.map((q) => (
          <QuestionnaireProgressCard key={q.questionnaireId} questionnaire={q} childId={childId} />
        ))}
      </div>
    </div>
  )
}

interface QuestionnaireProgressCardProps {
  questionnaire: QuestionnaireProgress
  childId: string
}

function QuestionnaireProgressCard({ questionnaire, childId }: QuestionnaireProgressCardProps) {
  const riskColor = getRiskColor(questionnaire.latestRisk)
  const trendIcon = getTrendIcon(questionnaire.trend)
  const improvement = calculateImprovement(questionnaire.scores)

  return (
    <Card className="p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-slate-900 mb-1">{questionnaire.questionnaireName}</h3>
          <p className="text-sm text-slate-600">{questionnaire.attemptCount} attempt(s)</p>
        </div>
        <div className={`px-3 py-1 rounded-full font-semibold ${riskColor}`}>
          {questionnaire.latestRisk || "N/A"}
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <p className="text-xs text-slate-600 mb-1">Latest Score</p>
          <p className="text-2xl font-bold text-slate-900">{questionnaire.latestScore ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs text-slate-600 mb-1">Average Score</p>
          <p className="text-2xl font-bold text-slate-900">{questionnaire.averageScore}</p>
        </div>
        <div>
          <p className="text-xs text-slate-600 mb-1">Trend</p>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-xl">{trendIcon}</span>
            <span className="text-sm font-semibold text-slate-700 capitalize">{questionnaire.trend}</span>
          </div>
        </div>
        <div>
          <p className="text-xs text-slate-600 mb-1">Completion</p>
          <p className="text-2xl font-bold text-slate-900">{questionnaire.completionRate}%</p>
        </div>
      </div>

      {/* Improvement Indicator */}
      {questionnaire.scores.length >= 2 && improvement !== 0 && (
        <div className={`p-3 rounded-lg mb-6 ${improvement > 0 ? "bg-green-50" : "bg-red-50"}`}>
          <p className={`text-sm font-medium ${improvement > 0 ? "text-green-700" : "text-red-700"}`}>
            {improvement > 0 ? "↓ Improving" : "↑ Worsening"} by {Math.abs(improvement)}% from first attempt
          </p>
        </div>
      )}

      {/* Score Timeline */}
      <div className="mb-6">
        <p className="text-sm font-semibold text-slate-900 mb-3">Score History</p>
        <div className="space-y-2">
          {questionnaire.attempts.slice(0, 5).map((attempt, idx) => (
            <div key={attempt._id} className="flex items-center gap-3 text-sm">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className="text-slate-600 flex-1">
                {new Date(attempt.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric"
                })}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">Score: {attempt.score}</span>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${getRiskColor(attempt.risk)}`}>
                  {attempt.risk}
                </span>
              </div>
            </div>
          ))}
        </div>
        {questionnaire.attempts.length > 5 && (
          <p className="text-xs text-slate-500 mt-2">... and {questionnaire.attempts.length - 5} more</p>
        )}
      </div>

      {/* Action */}
      <div className="flex gap-2">
        <Link href={`/caretaker/questionnaires?childId=${childId}`} className="flex-1">
          <Button variant="outline" className="w-full bg-transparent">
            <ArrowRight className="w-4 h-4 mr-2" />
            Take Again
          </Button>
        </Link>
        <Link href={`/caretaker/child/${childId}`} className="flex-1">
          <Button className="w-full">View Details</Button>
        </Link>
      </div>
    </Card>
  )
}

function getRiskColor(risk: string | null): string {
  if (!risk) return "text-slate-600 bg-slate-100"
  switch (risk.toLowerCase()) {
    case "high":
      return "text-red-700 bg-red-100"
    case "moderate":
    case "medium":
      return "text-yellow-700 bg-yellow-100"
    case "low":
      return "text-green-700 bg-green-100"
    default:
      return "text-slate-600 bg-slate-100"
  }
}

function getTrendIcon(trend: string): string {
  switch (trend) {
    case "improving":
      return "↓"
    case "worsening":
      return "↑"
    case "stable":
      return "→"
    default:
      return "−"
  }
}

function calculateImprovement(scores: number[]): number {
  if (scores.length < 2) return 0
  const first = scores[scores.length - 1]
  const latest = scores[0]
  return Math.round(((first - latest) / first) * 100)
}
