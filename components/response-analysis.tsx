"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  Area,
  AreaChart,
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

interface ResponseAnalysisProps {
  questionnaire: Questionnaire
  interviews: Interview[]
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#84cc16", "#f97316"]

export function ResponseAnalysis({ questionnaire, interviews }: ResponseAnalysisProps) {
  const getResponsesForQuestion = (questionId: string) => {
    return interviews.flatMap((interview) =>
      interview.responses.filter((response) => response.question_id === questionId),
    )
  }

  const analyzeMultipleChoice = (responses: Response[], options?: string[]) => {
    if (!options) return {}

    const counts: Record<string, number> = {}
    options.forEach((option) => (counts[option] = 0))

    responses.forEach((response) => {
      const answer = response.response_text.trim()
      if (counts.hasOwnProperty(answer)) {
        counts[answer]++
      }
    })

    return counts
  }

  const getResponseLength = (responses: Response[]) => {
    const lengths = responses.map((r) => r.response_text.length)
    return {
      avg: lengths.length > 0 ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : 0,
      min: lengths.length > 0 ? Math.min(...lengths) : 0,
      max: lengths.length > 0 ? Math.max(...lengths) : 0,
    }
  }

  const getResponseTrends = () => {
    const dailyResponses: Record<string, number> = {}

    interviews.forEach((interview) => {
      if (interview.completed_at) {
        const date = new Date(interview.completed_at).toISOString().split("T")[0]
        dailyResponses[date] = (dailyResponses[date] || 0) + 1
      }
    })

    return Object.entries(dailyResponses)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({
        date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        responses: count,
      }))
  }

  const getCompletionTimeData = () => {
    return interviews
      .filter((i) => i.started_at && i.completed_at)
      .map((interview, index) => {
        const start = new Date(interview.started_at)
        const end = new Date(interview.completed_at!)
        const minutes = Math.round((end.getTime() - start.getTime()) / (1000 * 60))
        return {
          interview: `Interview ${index + 1}`,
          duration: minutes,
        }
      })
  }

  if (interviews.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <p className="text-gray-500">
            No completed interviews yet. Responses will appear here once participants complete the interview.
          </p>
        </CardContent>
      </Card>
    )
  }

  const trendData = getResponseTrends()
  const completionData = getCompletionTimeData()

  return (
    <div className="space-y-6">
      {/* Overview Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        {trendData.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Response Trends</CardTitle>
              <CardDescription>Interview completions over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="responses" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {completionData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Completion Times</CardTitle>
              <CardDescription>Time taken to complete interviews</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={completionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="interview" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`${value} minutes`, "Duration"]} />
                  <Bar dataKey="duration" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Question Analysis */}
      {questionnaire.questions.map((question, index) => {
        const responses = getResponsesForQuestion(question.id)
        const responseRate = interviews.length > 0 ? (responses.length / interviews.length) * 100 : 0

        return (
          <Card key={question.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">Question {index + 1}</CardTitle>
                  <CardDescription className="mt-2">{question.question_text}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{question.question_type.replace("_", " ")}</Badge>
                  <Badge variant={responseRate === 100 ? "default" : "outline"}>
                    {responses.length}/{interviews.length} responses
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Response Rate:</span>
                <Progress value={responseRate} className="flex-1 max-w-xs" />
                <span className="text-sm font-medium">{responseRate.toFixed(0)}%</span>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="chart" className="w-full">
                <TabsList>
                  <TabsTrigger value="chart">Chart View</TabsTrigger>
                  <TabsTrigger value="data">Data View</TabsTrigger>
                </TabsList>

                <TabsContent value="chart" className="space-y-4">
                  {question.question_type === "multiple_choice" && question.options ? (
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Bar Chart */}
                      <div>
                        <h4 className="font-medium mb-3">Response Distribution</h4>
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart
                            data={Object.entries(analyzeMultipleChoice(responses, question.options)).map(
                              ([option, count]) => ({
                                option: option.length > 20 ? option.substring(0, 20) + "..." : option,
                                fullOption: option,
                                count,
                                percentage: responses.length > 0 ? ((count / responses.length) * 100).toFixed(1) : 0,
                              }),
                            )}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="option" />
                            <YAxis />
                            <Tooltip
                              formatter={(value, name, props) => [
                                `${value} responses (${props.payload.percentage}%)`,
                                props.payload.fullOption,
                              ]}
                            />
                            <Bar dataKey="count" fill="#3b82f6" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Pie Chart */}
                      <div>
                        <h4 className="font-medium mb-3">Response Breakdown</h4>
                        <ResponsiveContainer width="100%" height={250}>
                          <PieChart>
                            <Pie
                              data={Object.entries(analyzeMultipleChoice(responses, question.options)).map(
                                ([option, count], index) => ({
                                  name: option,
                                  value: count,
                                  percentage: responses.length > 0 ? ((count / responses.length) * 100).toFixed(1) : 0,
                                }),
                              )}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percentage }) => `${name}: ${percentage}%`}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {Object.entries(analyzeMultipleChoice(responses, question.options)).map(
                                (entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ),
                              )}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value} responses`, name]} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : question.question_type === "yes_no" ? (
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Yes/No Bar Chart */}
                      <div>
                        <h4 className="font-medium mb-3">Yes/No Distribution</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart
                            data={["Yes", "No"].map((option) => {
                              const count = responses.filter((r) =>
                                r.response_text.toLowerCase().includes(option.toLowerCase()),
                              ).length
                              const percentage = responses.length > 0 ? (count / responses.length) * 100 : 0
                              return { option, count, percentage: percentage.toFixed(1) }
                            })}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="option" />
                            <YAxis />
                            <Tooltip
                              formatter={(value, name, props) => [
                                `${value} responses (${props.payload.percentage}%)`,
                                name,
                              ]}
                            />
                            <Bar dataKey="count" fill="#10b981" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Yes/No Pie Chart */}
                      <div>
                        <h4 className="font-medium mb-3">Response Split</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <PieChart>
                            <Pie
                              data={["Yes", "No"].map((option) => {
                                const count = responses.filter((r) =>
                                  r.response_text.toLowerCase().includes(option.toLowerCase()),
                                ).length
                                return { name: option, value: count }
                              })}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, value, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              <Cell fill="#10b981" />
                              <Cell fill="#ef4444" />
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Response Length Distribution */}
                      <div>
                        <h4 className="font-medium mb-3">Response Length Analysis</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart
                            data={[
                              {
                                category: "Short (< 50 chars)",
                                count: responses.filter((r) => r.response_text.length < 50).length,
                              },
                              {
                                category: "Medium (50-200 chars)",
                                count: responses.filter(
                                  (r) => r.response_text.length >= 50 && r.response_text.length < 200,
                                ).length,
                              },
                              {
                                category: "Long (200+ chars)",
                                count: responses.filter((r) => r.response_text.length >= 200).length,
                              },
                            ]}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="category" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="count" fill="#f59e0b" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Response Statistics */}
                      <div>
                        <h4 className="font-medium mb-3">Response Statistics</h4>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div className="text-center p-4 bg-blue-50 rounded-lg">
                            <div className="font-semibold text-2xl text-blue-600">
                              {getResponseLength(responses).avg}
                            </div>
                            <div className="text-blue-800">Avg. Length</div>
                          </div>
                          <div className="text-center p-4 bg-green-50 rounded-lg">
                            <div className="font-semibold text-2xl text-green-600">
                              {getResponseLength(responses).min}
                            </div>
                            <div className="text-green-800">Min Length</div>
                          </div>
                          <div className="text-center p-4 bg-orange-50 rounded-lg">
                            <div className="font-semibold text-2xl text-orange-600">
                              {getResponseLength(responses).max}
                            </div>
                            <div className="text-orange-800">Max Length</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="data" className="space-y-4">
                  {question.question_type === "multiple_choice" && question.options ? (
                    <div className="space-y-3">
                      {Object.entries(analyzeMultipleChoice(responses, question.options)).map(([option, count]) => {
                        const percentage = responses.length > 0 ? (count / responses.length) * 100 : 0
                        return (
                          <div key={option} className="flex items-center gap-3">
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium">{option}</span>
                                <span className="text-sm text-gray-600">
                                  {count} ({percentage.toFixed(0)}%)
                                </span>
                              </div>
                              <Progress value={percentage} className="h-2" />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : question.question_type === "yes_no" ? (
                    <div className="space-y-3">
                      {["Yes", "No"].map((option) => {
                        const count = responses.filter((r) =>
                          r.response_text.toLowerCase().includes(option.toLowerCase()),
                        ).length
                        const percentage = responses.length > 0 ? (count / responses.length) * 100 : 0
                        return (
                          <div key={option} className="flex items-center gap-3">
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium">{option}</span>
                                <span className="text-sm text-gray-600">
                                  {count} ({percentage.toFixed(0)}%)
                                </span>
                              </div>
                              <Progress value={percentage} className="h-2" />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {responses.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-3">Sample Responses:</h4>
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {responses.slice(0, 5).map((response, idx) => (
                              <div key={response.id} className="p-3 bg-gray-50 rounded text-sm">
                                <div className="font-medium text-gray-600 mb-1">Participant {idx + 1}:</div>
                                <div className="text-gray-800">{response.response_text}</div>
                              </div>
                            ))}
                            {responses.length > 5 && (
                              <div className="text-center text-sm text-gray-500 py-2">
                                ... and {responses.length - 5} more responses
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
