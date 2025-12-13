import { apiClient } from "./api-client"

export interface AttemptData {
  _id: string
  date: string
  score: number
  risk: string
  progress?: {
    completedQuestions: number
    totalQuestions: number
    lastAnsweredAt: string
    status: 'draft' | 'in-progress' | 'completed'
  }
}

export interface QuestionnaireProgress {
  questionnaireId: string
  questionnaireName: string
  attempts: AttemptData[]
  scores: number[]
  risks: string[]
  averageScore: number | string
  trend: 'improving' | 'worsening' | 'stable'
  latestScore: number | null
  latestRisk: string | null
  completionRate: string | number
  attemptCount: number
}

export interface ProgressData {
  byQuestionnaire: Record<string, QuestionnaireProgress>
  totalAttempts: number
  childId: string
}

class ProgressService {
  /**
   * Get progress tracking data for a child
   */
  async getProgressData(childId: string): Promise<ProgressData | null> {
    try {
      const response = await apiClient.get<ProgressData>(`/assessments/progress/${childId}`)
      if (response.success && response.data) {
        return response.data
      }
      return null
    } catch (error) {
      console.error("[ProgressService] Error fetching progress:", error)
      return null
    }
  }

  /**
   * Get trend color based on trend type
   */
  getTrendColor(trend: string): string {
    switch (trend) {
      case "improving":
        return "text-green-600"
      case "worsening":
        return "text-red-600"
      case "stable":
        return "text-yellow-600"
      default:
        return "text-slate-600"
    }
  }

  /**
   * Get trend arrow icon based on trend type
   */
  getTrendArrow(trend: string): string {
    switch (trend) {
      case "improving":
        return "↓" // Score going down is improving for risk
      case "worsening":
        return "↑"
      case "stable":
        return "→"
      default:
        return "−"
    }
  }

  /**
   * Get risk color
   */
  getRiskColor(risk: string | null): string {
    if (!risk) return "text-slate-600"
    switch (risk.toLowerCase()) {
      case "high":
        return "text-red-600 bg-red-50"
      case "moderate":
      case "medium":
        return "text-yellow-600 bg-yellow-50"
      case "low":
        return "text-green-600 bg-green-50"
      default:
        return "text-slate-600 bg-slate-50"
    }
  }

  /**
   * Calculate percentage improvement from first to latest
   */
  calculateImprovement(scores: number[]): number {
    if (scores.length < 2) return 0
    const first = scores[scores.length - 1]
    const latest = scores[0]
    return Math.round(((first - latest) / first) * 100)
  }
}

export const progressService = new ProgressService()
