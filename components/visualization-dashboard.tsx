"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar,
  Legend,
} from "recharts"

interface Response {
  id: string
  question_id: string
  response_text: string
  created_at: string
}

interface Interview {
  id: string
  participant_name: string
  status: string
  responses: Response[]
  started_at: string
  completed_at?: string
}

interface Question {
  id: string
  question_text: string
  question_type: string
  options?: string[]
  order_index: number
}

interface Questionnaire {
  questions: Question[]
}

interface VisualizationDashboardProps {
  questionnaire: Questionnaire
  interviews: Interview[]
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#84cc16", "#f97316"]

export function VisualizationDashboard({ questionnaire, interviews }: VisualizationDashboardProps) {
  // Response rate by question
  const getQuestionResponseRates = () => {
    return questionnaire.questions.map((question, index) => {
      const responses = interviews.flatMap((interview) =>
        interview.responses.filter((response) => response.question_id === question.id),
      )
      const responseRate = interviews.length > 0 ? (responses.length / interviews.length) * 100 : 0

      return {
        question: `Q${index + 1}`,
        fullQuestion:
          question.question_text.length > 30 ? question.question_text.substring(0, 30) + "..." : question.question_text,
        responseRate: Math.round(responseRate),
        responses: responses.length,
        total: interviews.length,
      }
    })
  }

  // Interview completion over time
  const getCompletionTrend = () => {
    const dailyCompletions: Record<string, number> = {}

    interviews.forEach((interview) => {
      if (interview.completed_at) {
        const date = new Date(interview.completed_at).toISOString().split("T")[0]
        dailyCompletions[date] = (dailyCompletions[date] || 0) + 1
      }
    })

    return Object.entries(dailyCompletions)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count], index, array) => {
        const cumulative = array.slice(0, index + 1).reduce((sum, [, c]) => sum + c, 0)
        return {
          date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          daily: count,
          cumulative,
        }
      })
  }

  // Response length distribution
  const getResponseLengthDistribution = () => {
    const allResponses = interviews.flatMap((interview) => interview.responses)
    const lengths = allResponses.map((r) => r.response_text.length)

    return [
      { category: "Very Short (< 25)", count: lengths.filter((l) => l < 25).length, color: "#ef4444" },
      { category: "Short (25-100)", count: lengths.filter((l) => l >= 25 && l < 100).length, color: "#f59e0b" },
      { category: "Medium (100-300)", count: lengths.filter((l) => l >= 100 && l < 300).length, color: "#10b981" },
      { category: "Long (300+)", count: lengths.filter((l) => l >= 300).length, color: "#3b82f6" },
    ]
  }

  // Interview duration analysis
  const getDurationAnalysis = () => {
    const durations = interviews
      .filter((i) => i.started_at && i.completed_at)
      .map((interview) => {
        const start = new Date(interview.started_at)
        const end = new Date(interview.completed_at!)
        return Math.round((end.getTime() - start.getTime()) / (1000 * 60))
      })

    if (durations.length === 0) return []

    const ranges = [
      { range: "< 5 min", min: 0, max: 5, color: "#ef4444" },
      { range: "5-10 min", min: 5, max: 10, color: "#f59e0b" },
      { range: "10-20 min", min: 10, max: 20, color: "#10b981" },
      { range: "20+ min", min: 20, max: Number.POSITIVE_INFINITY, color: "#3b82f6" },
    ]

    return ranges.map(({ range, min, max, color }) => ({
      range,
      count: durations.filter((d) => d >= min && d < max).length,
      color,
    }))
  }

  // Question type distribution
  const getQuestionTypeDistribution = () => {
    const types: Record<string, number> = {}
    questionnaire.questions.forEach((q) => {
      const type = q.question_type.replace("_", " ")
      types[type] = (types[type] || 0) + 1
    })

    return Object.entries(types).map(([type, count], index) => ({
      type: type.charAt(0).toUpperCase() + type.slice(1),
      count,
      color: COLORS[index % COLORS.length],
    }))
  }

  const responseRateData = getQuestionResponseRates()
  const completionTrendData = getCompletionTrend()
  const lengthDistributionData = getResponseLengthDistribution()
  const durationData = getDurationAnalysis()
  const questionTypeData = getQuestionTypeDistribution()

  if (interviews.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <p className="text-gray-500">No data available for visualization. Complete interviews will appear here.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Row - Key Metrics */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Response Rates by Question</CardTitle>
            <CardDescription>Percentage of participants who answered each question</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={responseRateData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis dataKey="question" type="category" width={40} />
                <Tooltip
                  formatter={(value, name, props) => [
                    `${value}% (${props.payload.responses}/${props.payload.total})`,
                    "Response Rate",
                  ]}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.fullQuestion || label}
                />
                <Bar dataKey="responseRate" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {completionTrendData.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Interview Completion Trend</CardTitle>
              <CardDescription>Daily and cumulative interview completions</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={completionTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    stackId="1"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.6}
                  />
                  <Area type="monotone" dataKey="daily" stackId="2" stroke="#10b981" fill="#10b981" fillOpacity={0.8} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Middle Row - Response Analysis */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Response Length Distribution</CardTitle>
            <CardDescription>How detailed are participant responses?</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={lengthDistributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ category, count, percent }) => `${category}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {lengthDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} responses`, "Count"]} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {durationData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Interview Duration</CardTitle>
              <CardDescription>Time taken to complete interviews</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={durationData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`${value} interviews`, "Count"]} />
                  <Bar dataKey="count" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Question Types</CardTitle>
            <CardDescription>Distribution of question types in your survey</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="80%" data={questionTypeData}>
                <RadialBar dataKey="count" cornerRadius={10} fill="#8884d8" />
                <Tooltip formatter={(value, name, props) => [`${value} questions`, props.payload.type]} />
                <Legend />
              </RadialBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row - Detailed Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Research Overview</CardTitle>
          <CardDescription>Key statistics and insights from your data collection</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-3xl font-bold text-blue-600">
                {Math.round(
                  (interviews.filter((i) => i.status === "completed").length / Math.max(interviews.length, 1)) * 100,
                )}
                %
              </div>
              <div className="text-sm text-blue-800">Completion Rate</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-3xl font-bold text-green-600">
                {interviews.reduce((sum, i) => sum + i.responses.length, 0)}
              </div>
              <div className="text-sm text-green-800">Total Responses</div>
            </div>

            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-3xl font-bold text-orange-600">
                {Math.round(
                  interviews
                    .filter((i) => i.started_at && i.completed_at)
                    .reduce((sum, i) => {
                      const duration =
                        (new Date(i.completed_at!).getTime() - new Date(i.started_at).getTime()) / (1000 * 60)
                      return sum + duration
                    }, 0) / Math.max(interviews.filter((i) => i.completed_at).length, 1),
                )}
                m
              </div>
              <div className="text-sm text-orange-800">Avg Duration</div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-3xl font-bold text-purple-600">
                {Math.round(
                  interviews.reduce(
                    (sum, i) => sum + i.responses.reduce((rSum, r) => rSum + r.response_text.length, 0),
                    0,
                  ) /
                    Math.max(
                      interviews.reduce((sum, i) => sum + i.responses.length, 0),
                      1,
                    ),
                )}
              </div>
              <div className="text-sm text-purple-800">Avg Response Length</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
