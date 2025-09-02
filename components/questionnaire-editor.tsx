"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Brain, ArrowLeft, Plus, Trash2, GripVertical, Copy, Eye } from "lucide-react"
import Link from "next/link"
import { ShareInterviewDialog } from "@/components/share-interview-dialog"

interface Question {
  id?: string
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
  is_active: boolean
  questions: Question[]
}

interface QuestionnaireEditorProps {
  questionnaire: Questionnaire
}

export function QuestionnaireEditor({ questionnaire }: QuestionnaireEditorProps) {
  const [title, setTitle] = useState(questionnaire.title)
  const [description, setDescription] = useState(questionnaire.description || "")
  const [isActive, setIsActive] = useState(questionnaire.is_active)
  const [questions, setQuestions] = useState<Question[]>(
    questionnaire.questions.sort((a, b) => a.order_index - b.order_index),
  )
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()

  const addQuestion = () => {
    const newQuestion: Question = {
      question_text: "",
      question_type: "open_ended",
      order_index: questions.length,
      is_required: true,
    }
    setQuestions([...questions, newQuestion])
  }

  const updateQuestion = (index: number, field: keyof Question, value: any) => {
    const updatedQuestions = [...questions]
    updatedQuestions[index] = { ...updatedQuestions[index], [field]: value }
    setQuestions(updatedQuestions)
  }

  const deleteQuestion = (index: number) => {
    const updatedQuestions = questions.filter((_, i) => i !== index)
    // Reorder remaining questions
    updatedQuestions.forEach((q, i) => {
      q.order_index = i
    })
    setQuestions(updatedQuestions)
  }

  const duplicateQuestion = (index: number) => {
    const questionToDuplicate = { ...questions[index] }
    delete questionToDuplicate.id // Remove ID so it creates a new question
    questionToDuplicate.order_index = questions.length
    setQuestions([...questions, questionToDuplicate])
  }

  const moveQuestion = (index: number, direction: "up" | "down") => {
    if ((direction === "up" && index === 0) || (direction === "down" && index === questions.length - 1)) {
      return
    }

    const updatedQuestions = [...questions]
    const targetIndex = direction === "up" ? index - 1 : index + 1

    // Swap questions
    ;[updatedQuestions[index], updatedQuestions[targetIndex]] = [updatedQuestions[targetIndex], updatedQuestions[index]]

    // Update order indices
    updatedQuestions[index].order_index = index
    updatedQuestions[targetIndex].order_index = targetIndex

    setQuestions(updatedQuestions)
  }

  const handleSave = async () => {
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    const supabase = createClient()

    try {
      // Update questionnaire
      const { error: questionnaireError } = await supabase
        .from("questionnaires")
        .update({
          title,
          description,
          is_active: isActive,
        })
        .eq("id", questionnaire.id)

      if (questionnaireError) throw questionnaireError

      // Delete existing questions
      const { error: deleteError } = await supabase.from("questions").delete().eq("questionnaire_id", questionnaire.id)

      if (deleteError) throw deleteError

      // Insert new questions
      if (questions.length > 0) {
        const questionsToInsert = questions.map((q) => ({
          questionnaire_id: questionnaire.id,
          question_text: q.question_text,
          question_type: q.question_type,
          options: q.options || null,
          order_index: q.order_index,
          is_required: q.is_required,
        }))

        const { error: insertError } = await supabase.from("questions").insert(questionsToInsert)

        if (insertError) throw insertError
      }

      setSuccess("Questionnaire saved successfully!")
      setTimeout(() => setSuccess(null), 3000)
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const getShareableLink = () => {
    return `${window.location.origin}/interview/${questionnaire.id}`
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
              <h1 className="text-xl font-bold text-gray-900">Edit Questionnaire</h1>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg border bg-gray-50">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isActive ? "bg-green-500" : "bg-gray-400"}`} />
                <span className="text-sm font-medium">{isActive ? "Active" : "Inactive"}</span>
              </div>
              <div className="h-4 w-px bg-gray-300" />
              <button
                onClick={() => setIsActive(!isActive)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  isActive
                    ? "bg-green-100 text-green-700 hover:bg-green-200"
                    : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                }`}
              >
                {isActive ? "Deactivate" : "Activate"}
              </button>
            </div>

            <ShareInterviewDialog questionnaireId={questionnaire.id} questionnaireTitle={title} isActive={isActive} />
            <Button variant="outline" asChild>
              <Link href={`/preview/${questionnaire.id}`} target="_blank">
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Link>
            </Button>
            <Button onClick={handleSave} disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {!isActive && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <div>
                  <h3 className="font-medium text-amber-900">Questionnaire is Inactive</h3>
                  <p className="text-sm text-amber-700 mt-1">
                    Participants cannot access this questionnaire until you activate it. Use the toggle in the header or
                    the checkbox below to activate.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Success/Error Messages */}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-600">{success}</p>
            </div>
          )}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Questionnaire Details */}
          <Card>
            <CardHeader>
              <CardTitle>Questionnaire Details</CardTitle>
              <CardDescription>Basic information about your research questionnaire</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Customer Satisfaction Survey"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the purpose and goals of this research..."
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-3 p-3 rounded-lg border bg-gray-50">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="flex-1">
                  <Label htmlFor="is_active" className="font-medium">
                    Active Status
                  </Label>
                  <p className="text-sm text-gray-600 mt-1">
                    {isActive
                      ? "Participants can access and complete this questionnaire"
                      : "Questionnaire is hidden from participants"}
                  </p>
                </div>
                <div className={`w-2 h-2 rounded-full ${isActive ? "bg-green-500" : "bg-gray-400"}`} />
              </div>
            </CardContent>
          </Card>

          {/* Questions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Questions</CardTitle>
                  <CardDescription>Add and manage your research questions</CardDescription>
                </div>
                <Button onClick={addQuestion}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Question
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {questions.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No questions added yet</p>
                  <Button onClick={addQuestion}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Question
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((question, index) => (
                    <Card key={index} className="border-l-4 border-l-blue-500">
                      <CardContent className="pt-6">
                        <div className="space-y-4">
                          {/* Question Header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <GripVertical className="h-4 w-4 text-gray-400" />
                              <span className="text-sm font-medium text-gray-600">Question {index + 1}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => moveQuestion(index, "up")}
                                disabled={index === 0}
                              >
                                ↑
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => moveQuestion(index, "down")}
                                disabled={index === questions.length - 1}
                              >
                                ↓
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => duplicateQuestion(index)}>
                                <Copy className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => deleteQuestion(index)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Question Text */}
                          <div className="grid gap-2">
                            <Label>Question Text *</Label>
                            <Textarea
                              value={question.question_text}
                              onChange={(e) => updateQuestion(index, "question_text", e.target.value)}
                              placeholder="Enter your question..."
                              rows={2}
                            />
                          </div>

                          {/* Question Type */}
                          <div className="grid gap-2">
                            <Label>Question Type</Label>
                            <Select
                              value={question.question_type}
                              onValueChange={(value) => updateQuestion(index, "question_type", value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open_ended">Open Ended</SelectItem>
                                <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                                <SelectItem value="rating">Rating Scale</SelectItem>
                                <SelectItem value="yes_no">Yes/No</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Multiple Choice Options */}
                          {question.question_type === "multiple_choice" && (
                            <div className="grid gap-2">
                              <Label>Options</Label>
                              <div className="space-y-2">
                                {(question.options || []).map((option, optionIndex) => (
                                  <div key={optionIndex} className="flex items-center gap-2">
                                    <Input
                                      value={option}
                                      onChange={(e) => {
                                        const newOptions = [...(question.options || [])]
                                        newOptions[optionIndex] = e.target.value
                                        updateQuestion(index, "options", newOptions)
                                      }}
                                      placeholder={`Option ${optionIndex + 1}`}
                                    />
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        const newOptions = (question.options || []).filter((_, i) => i !== optionIndex)
                                        updateQuestion(index, "options", newOptions)
                                      }}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                ))}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const newOptions = [...(question.options || []), ""]
                                    updateQuestion(index, "options", newOptions)
                                  }}
                                >
                                  <Plus className="h-4 w-4 mr-2" />
                                  Add Option
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Required Toggle */}
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              id={`required-${index}`}
                              checked={question.is_required}
                              onChange={(e) => updateQuestion(index, "is_required", e.target.checked)}
                              className="rounded border-gray-300"
                            />
                            <Label htmlFor={`required-${index}`}>Required question</Label>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
