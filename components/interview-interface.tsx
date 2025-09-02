"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Brain, Send, User, Bot, Eye } from "lucide-react"

interface Question {
  id: string
  question_text: string
  question_type: "open_ended" | "multiple_choice" | "rating" | "yes_no"
  options?: string[]
  order_index: number
  is_required: boolean
}

interface Questionnaire {
  id: string
  title: string
  description: string
  questions: Question[]
  researcher: {
    name: string
    organization?: string
  }
}

interface InterviewInterfaceProps {
  questionnaire: Questionnaire
  isPreview?: boolean
}

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
}

export function InterviewInterface({ questionnaire, isPreview = false }: InterviewInterfaceProps) {
  const [participantName, setParticipantName] = useState(isPreview ? "Preview User" : "")
  const [participantEmail, setParticipantEmail] = useState("")
  const [hasStarted, setHasStarted] = useState(false)
  const [interviewId, setInterviewId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isChatLoading, setIsChatLoading] = useState(false)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isChatLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsChatLoading(true)

    try {
      const response = await fetch("/api/interview-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          questionnaireId: questionnaire.id,
          interviewId,
          questions: questionnaire.questions,
          isPreview,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const data = await response.json()
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          data.content ||
          data.message ||
          "I apologize, but I didn't receive a proper response. Could you please try again?",
      }

      setMessages((prev) => [...prev, assistantMessage])

      if (assistantMessage.content.includes("Thank you for completing") && !isPreview) {
        await completeInterview()
      }
    } catch (error) {
      console.error("Error sending message:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "I apologize, but there was an error processing your response. Please try again.",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsChatLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }

  const startInterview = async () => {
    if (!participantName.trim()) return

    if (isPreview) {
      setHasStarted(true)
      const welcomeMessage: Message = {
        id: "welcome",
        role: "assistant",
        content: `Hello ${participantName}! Welcome to this research interview preview. I'm your AI research assistant, and I'll be guiding you through ${questionnaire.questions.length} questions about "${questionnaire.title}". 

This is a preview mode, so your responses won't be saved to the database. Let's begin with the first question when you're ready!`,
      }
      setMessages([welcomeMessage])
      return
    }

    setIsLoading(true)
    const supabase = createClient()

    try {
      const { data, error } = await supabase
        .from("interviews")
        .insert({
          questionnaire_id: questionnaire.id,
          participant_name: participantName,
          participant_email: participantEmail || null,
          status: "in_progress",
          started_at: new Date().toISOString(),
          transcript: [],
        })
        .select()
        .single()

      if (error) throw error

      setInterviewId(data.id)
      setHasStarted(true)

      const welcomeMessage: Message = {
        id: "welcome",
        role: "assistant",
        content: `Hello ${participantName}! Welcome to this research interview. I'm your AI research assistant, and I'll be guiding you through ${questionnaire.questions.length} questions about "${questionnaire.title}". 

Your responses will be recorded for research purposes. Please feel free to elaborate on your answers - I may ask follow-up questions for clarity. Let's begin with the first question when you're ready!`,
      }
      setMessages([welcomeMessage])
    } catch (error) {
      console.error("Error starting interview:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const completeInterview = async () => {
    if (!interviewId || isPreview) return

    const supabase = createClient()

    try {
      await supabase
        .from("interviews")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          transcript: messages,
        })
        .eq("id", interviewId)
    } catch (error) {
      console.error("Error completing interview:", error)
    }
  }

  if (!hasStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Brain className="h-8 w-8 text-blue-600" />
                <h1 className="text-2xl font-bold text-gray-900">AI Research Interview</h1>
              </div>
              <p className="text-gray-600">Powered by AI Research Assistant</p>
              {isPreview && (
                <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm mt-2">
                  <Eye className="h-4 w-4" />
                  Preview Mode
                </div>
              )}
            </div>

            {/* Interview Info */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>{questionnaire.title}</CardTitle>
                <CardDescription>
                  {questionnaire.description && <span className="block mb-2">{questionnaire.description}</span>}
                  <span className="text-sm">
                    Research by {questionnaire.researcher.name}
                    {questionnaire.researcher.organization && ` from ${questionnaire.researcher.organization}`}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-900 mb-2">What to expect:</h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• An AI assistant will guide you through {questionnaire.questions.length} questions</li>
                    <li>• The conversation is natural - feel free to elaborate on your answers</li>
                    <li>• The AI may ask follow-up questions for clarity</li>
                    <li>• Your responses will be recorded for research purposes</li>
                    <li>• The interview typically takes 10-15 minutes</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Participant Info */}
            <Card>
              <CardHeader>
                <CardTitle>Before We Begin</CardTitle>
                <CardDescription>
                  {isPreview ? "Preview the participant experience" : "Please provide some basic information"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Your Name *</Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Enter your name"
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      required
                      disabled={isPreview}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="email">Email (Optional)</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your.email@example.com"
                      value={participantEmail}
                      onChange={(e) => setParticipantEmail(e.target.value)}
                      disabled={isPreview}
                    />
                    <p className="text-xs text-gray-500">
                      {isPreview
                        ? "In preview mode, no data will be saved to the database"
                        : "Providing your email allows the researcher to follow up if needed"}
                    </p>
                  </div>

                  <Button onClick={startInterview} disabled={!participantName.trim() || isLoading} className="w-full">
                    {isLoading ? "Starting Interview..." : isPreview ? "Start Preview" : "Start Interview"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-6 w-6 text-blue-600" />
              <div>
                <h1 className="text-lg font-bold text-gray-900">{questionnaire.title}</h1>
                <p className="text-sm text-gray-600">
                  Interview with {participantName}
                  {isPreview && (
                    <span className="ml-2 inline-flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs">
                      <Eye className="h-3 w-3" />
                      Preview
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="text-sm text-gray-500">
              Question {Math.min(messages.filter((m) => m.role === "assistant").length, questionnaire.questions.length)}{" "}
              of {questionnaire.questions.length}
            </div>
          </div>
        </div>
      </header>

      {/* Chat Interface */}
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto">
          <Card className="h-[600px] flex flex-col">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Interview Conversation</CardTitle>
              <CardDescription>
                Have a natural conversation with our AI assistant. Feel free to elaborate on your answers.
                {isPreview && (
                  <span className="block mt-1 text-blue-600">This is a preview - no responses will be saved.</span>
                )}
              </CardDescription>
            </CardHeader>

            {/* Messages */}
            <CardContent className="flex-1 overflow-y-auto space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start gap-3 ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                >
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      message.role === "user" ? "bg-green-100" : "bg-blue-100"
                    }`}
                  >
                    {message.role === "user" ? (
                      <User className="h-4 w-4 text-green-600" />
                    ) : (
                      <Bot className="h-4 w-4 text-blue-600" />
                    )}
                  </div>
                  <div
                    className={`flex-1 p-3 rounded-lg ${
                      message.role === "user"
                        ? "bg-green-50 text-green-900 ml-12"
                        : "bg-white border text-gray-900 mr-12"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              ))}

              {isChatLoading && (
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1 p-3 rounded-lg bg-white border text-gray-900 mr-12">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                      <div
                        className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </CardContent>

            {/* Input */}
            <div className="border-t p-4">
              <form onSubmit={handleSubmit} className="flex gap-2">
                <Textarea
                  value={input}
                  onChange={handleInputChange}
                  placeholder="Type your response here..."
                  className="flex-1 min-h-[60px] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      handleSubmit(e)
                    }
                  }}
                />
                <Button type="submit" disabled={!input.trim() || isChatLoading} className="self-end">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              <p className="text-xs text-gray-500 mt-2">Press Enter to send, Shift+Enter for new line</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
