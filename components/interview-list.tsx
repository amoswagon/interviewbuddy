"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Eye, UsersIcon, Clock, MessageSquare } from "lucide-react"

interface Interview {
  id: string
  participant_name: string
  participant_email?: string
  status: string
  started_at: string
  completed_at?: string
  transcript: any[]
  responses: any[]
}

interface InterviewListProps {
  interviews: Interview[]
}

export function InterviewList({ interviews }: InterviewListProps) {
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default"
      case "in_progress":
        return "secondary"
      case "abandoned":
        return "destructive"
      default:
        return "outline"
    }
  }

  const formatDuration = (startTime: string, endTime?: string) => {
    if (!endTime) return "In progress"
    const start = new Date(startTime)
    const end = new Date(endTime)
    const minutes = Math.round((end.getTime() - start.getTime()) / (1000 * 60))
    return `${minutes} minutes`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (interviews.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <UsersIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">
            No interviews yet. Share your questionnaire link to start collecting responses.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {interviews.map((interview) => (
        <Card key={interview.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UsersIcon className="h-5 w-5 text-gray-400" />
                <div>
                  <CardTitle className="text-lg">{interview.participant_name}</CardTitle>
                  {interview.participant_email && <CardDescription>{interview.participant_email}</CardDescription>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={getStatusColor(interview.status)}>{interview.status.replace("_", " ")}</Badge>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" onClick={() => setSelectedInterview(interview)}>
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Interview Details: {interview.participant_name}</DialogTitle>
                      <DialogDescription>
                        {interview.status === "completed" ? "Completed" : "In Progress"} • Started{" "}
                        {formatDate(interview.started_at)}
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6">
                      {/* Interview Stats */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div className="font-semibold">{interview.responses.length}</div>
                          <div className="text-sm text-gray-600">Responses</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div className="font-semibold">
                            {formatDuration(interview.started_at, interview.completed_at)}
                          </div>
                          <div className="text-sm text-gray-600">Duration</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div className="font-semibold">{interview.transcript?.length || 0}</div>
                          <div className="text-sm text-gray-600">Messages</div>
                        </div>
                      </div>

                      {/* Transcript */}
                      {interview.transcript && interview.transcript.length > 0 && (
                        <div>
                          <h3 className="font-semibold mb-3 flex items-center gap-2">
                            <MessageSquare className="h-4 w-4" />
                            Interview Transcript
                          </h3>
                          <div className="space-y-3 max-h-96 overflow-y-auto border rounded-lg p-4">
                            {interview.transcript.map((message: any, index: number) => (
                              <div
                                key={index}
                                className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                              >
                                <div
                                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                                    message.role === "user"
                                      ? "bg-green-100 text-green-700"
                                      : "bg-blue-100 text-blue-700"
                                  }`}
                                >
                                  {message.role === "user" ? "P" : "AI"}
                                </div>
                                <div
                                  className={`flex-1 p-3 rounded-lg text-sm ${
                                    message.role === "user" ? "bg-green-50 ml-12" : "bg-blue-50 mr-12"
                                  }`}
                                >
                                  {message.content}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Started: {formatDate(interview.started_at)}
                </span>
                {interview.completed_at && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    Completed: {formatDate(interview.completed_at)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4">
                <span>{interview.responses.length} responses</span>
                <span>{formatDuration(interview.started_at, interview.completed_at)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
