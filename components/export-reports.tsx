"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, FileText, Table, BarChart3 } from "lucide-react"

interface Questionnaire {
  id: string
  title: string
  questions: any[]
  interviews: any[]
}

interface ExportReportsProps {
  questionnaire: Questionnaire
}

export function ExportReports({ questionnaire }: ExportReportsProps) {
  const [isExporting, setIsExporting] = useState<string | null>(null)

  const exportData = async (format: string) => {
    setIsExporting(format)
    try {
      const response = await fetch("/api/export-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionnaireId: questionnaire.id,
          format,
        }),
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `${questionnaire.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${format}.${format === "csv" ? "csv" : "pdf"}`
        a.click()
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error("Export error:", error)
    } finally {
      setIsExporting(null)
    }
  }

  const completedInterviews = questionnaire.interviews.filter((i) => i.status === "completed")

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Export Options</CardTitle>
          <CardDescription>Download your research data and reports in various formats</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <FileText className="h-12 w-12 mx-auto text-blue-600" />
                  <div>
                    <h3 className="font-semibold">PDF Report</h3>
                    <p className="text-sm text-gray-600">Comprehensive report with analysis and insights</p>
                  </div>
                  <Button
                    onClick={() => exportData("pdf")}
                    disabled={completedInterviews.length === 0 || isExporting === "pdf"}
                    className="w-full"
                  >
                    {isExporting === "pdf" ? (
                      "Generating..."
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-dashed">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <Table className="h-12 w-12 mx-auto text-green-600" />
                  <div>
                    <h3 className="font-semibold">CSV Data</h3>
                    <p className="text-sm text-gray-600">Raw response data for further analysis</p>
                  </div>
                  <Button
                    onClick={() => exportData("csv")}
                    disabled={completedInterviews.length === 0 || isExporting === "csv"}
                    variant="outline"
                    className="w-full"
                  >
                    {isExporting === "csv" ? (
                      "Generating..."
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Download CSV
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {completedInterviews.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Complete at least one interview to enable exports</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Report Summary</CardTitle>
          <CardDescription>Overview of what will be included in your exports</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Total Questions:</span>
              <span className="font-medium">{questionnaire.questions.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Completed Interviews:</span>
              <span className="font-medium">{completedInterviews.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Total Responses:</span>
              <span className="font-medium">
                {completedInterviews.reduce((sum, interview) => sum + interview.responses.length, 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Data Collection Period:</span>
              <span className="font-medium">
                {questionnaire.interviews.length > 0
                  ? `${new Date(Math.min(...questionnaire.interviews.map((i) => new Date(i.started_at).getTime()))).toLocaleDateString()} - ${new Date().toLocaleDateString()}`
                  : "No data yet"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
