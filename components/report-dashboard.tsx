"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Brain, ArrowLeft, FileText, Users, Clock, TrendingUp, BarChart3 } from "lucide-react"
import Link from "next/link"
import { InterviewList } from "@/components/interview-list"
import { ResponseAnalysis } from "@/components/response-analysis"
import { ExportReports } from "@/components/export-reports"
import { VisualizationDashboard } from "@/components/visualization-dashboard"

interface Response {
  id: string
  question_id: string
  response_text: string
  created_at: string
}

interface Interview {
  id: string
  participant_name: string
  participant_email?: string
  status: string
  started_at: string
  completed_at?: string
  transcript: any[]
  responses: Response[]
}

interface Question {
  id: string
  question_text: string
  question_type: string
  options?: string[]
  order_index: number
  is_required: boolean
}

interface Questionnaire {
  id: string
  title: string
  description: string
  is_active: boolean
  created_at: string
  questions: Question[]
  interviews: Interview[]
}

interface ReportDashboardProps {
  questionnaire: Questionnaire
}

export function ReportDashboard({ questionnaire }: ReportDashboardProps) {
  const [insights, setInsights] = useState<string | null>(null)
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false)

  const completedInterviews = questionnaire.interviews.filter((i) => i.status === "completed")
  const totalResponses = completedInterviews.reduce((sum, interview) => sum + interview.responses.length, 0)
  const averageCompletionTime = calculateAverageCompletionTime(completedInterviews)
  const completionRate =
    questionnaire.interviews.length > 0 ? (completedInterviews.length / questionnaire.interviews.length) * 100 : 0

  const generateInsights = async () => {
    if (completedInterviews.length === 0) return

    setIsGeneratingInsights(true)
    try {
      const response = await fetch("/api/generate-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionnaire,
          interviews: completedInterviews,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setInsights(data.insights)
      }
    } catch (error) {
      console.error("Error generating insights:", error)
    } finally {
      setIsGeneratingInsights(false)
    }
  }

  function calculateAverageCompletionTime(interviews: Interview[]): number {
    const completedWithTimes = interviews.filter((i) => i.started_at && i.completed_at)
    if (completedWithTimes.length === 0) return 0

    const totalMinutes = completedWithTimes.reduce((sum, interview) => {
      const start = new Date(interview.started_at)
      const end = new Date(interview.completed_at!)
      return sum + (end.getTime() - start.getTime()) / (1000 * 60)
    }, 0)

    return Math.round(totalMinutes / completedWithTimes.length)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <Brain className="h-6 w-6 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">{questionnaire.title}</h1>
                <p className="text-sm text-gray-600">Research Results & Analysis</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ExportReports questionnaire={questionnaire} />
            <Button variant="outline" asChild>
              <Link href={`/dashboard/questionnaires/${questionnaire.id}`}>Edit Questionnaire</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Overview Stats */}
          <div className="grid md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Interviews</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{questionnaire.interviews.length}</div>
                <p className="text-xs text-muted-foreground">{completedInterviews.length} completed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{completionRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">
                  {questionnaire.interviews.length - completedInterviews.length} in progress
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Responses</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalResponses}</div>
                <p className="text-xs text-muted-foreground">Across {questionnaire.questions.length} questions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Time</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{averageCompletionTime}m</div>
                <p className="text-xs text-muted-foreground">Average completion time</p>
              </CardContent>
            </Card>
          </div>

          {/* AI Insights */}
          {completedInterviews.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5 text-blue-600" />
                      AI-Generated Insights
                    </CardTitle>
                    <CardDescription>Automated analysis of your research data</CardDescription>
                  </div>
                  <Button onClick={generateInsights} disabled={isGeneratingInsights} variant="outline">
                    {isGeneratingInsights ? "Generating..." : "Generate Insights"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {insights ? (
                  <div className="prose max-w-none">
                    <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                      <div className="whitespace-pre-wrap text-sm text-blue-900">{insights}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Brain className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>Click "Generate Insights" to get AI-powered analysis of your research data</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Main Content Tabs */}
          <Tabs defaultValue="visualizations" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="visualizations">
                <BarChart3 className="h-4 w-4 mr-2" />
                Visualizations
              </TabsTrigger>
              <TabsTrigger value="responses">Response Analysis</TabsTrigger>
              <TabsTrigger value="interviews">Interview Details</TabsTrigger>
              <TabsTrigger value="export">Export & Reports</TabsTrigger>
            </TabsList>

            <TabsContent value="visualizations" className="space-y-6">
              <VisualizationDashboard questionnaire={questionnaire} interviews={completedInterviews} />
            </TabsContent>

            <TabsContent value="responses" className="space-y-6">
              <ResponseAnalysis questionnaire={questionnaire} interviews={completedInterviews} />
            </TabsContent>

            <TabsContent value="interviews" className="space-y-6">
              <InterviewList interviews={questionnaire.interviews} />
            </TabsContent>

            <TabsContent value="export" className="space-y-6">
              <ExportReports questionnaire={questionnaire} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
