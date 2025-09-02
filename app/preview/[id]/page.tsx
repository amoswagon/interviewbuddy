"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { InterviewInterface } from "@/components/interview-interface"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Brain, Eye, Loader2 } from "lucide-react"

interface Questionnaire {
  id: string
  title: string
  description: string
  is_active: boolean
  questions: Array<{
    id: string
    question_text: string
    question_type: string
    options: string[] | null
    order_index: number
    is_required: boolean
  }>
  researcher: {
    name: string
    organization: string | null
  }
}

export default function PreviewPage() {
  const params = useParams()
  const id = params.id as string
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadQuestionnaire() {
      const supabase = createClient()

      try {
        // Get questionnaire with questions (allow inactive questionnaires for preview)
        const { data, error } = await supabase
          .from("questionnaires")
          .select(`
            *,
            questions:questions(*),
            researcher:researchers(name, organization)
          `)
          .eq("id", id)
          .single()

        if (error) throw error

        if (data) {
          // Sort questions by order
          data.questions.sort((a: any, b: any) => a.order_index - b.order_index)
          setQuestionnaire(data)
        }
      } catch (err) {
        console.error("[v0] Error loading questionnaire for preview:", err)
        setError("Failed to load questionnaire")
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      loadQuestionnaire()
    }
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading preview...</p>
        </div>
      </div>
    )
  }

  if (error || !questionnaire) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Questionnaire Not Found</h1>
          <p className="text-gray-600">This questionnaire doesn't exist or you don't have access to it.</p>
        </div>
      </div>
    )
  }

  // If questionnaire has no questions, show a helpful message
  if (questionnaire.questions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="h-6 w-6 text-blue-600" />
                  <CardTitle>Preview Mode</CardTitle>
                </div>
                <CardDescription>This is how your questionnaire will appear to participants</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">{questionnaire.title}</h2>
                  {questionnaire.description && <p className="text-gray-600 mb-4">{questionnaire.description}</p>}
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-yellow-800 font-medium">No Questions Added</p>
                    <p className="text-yellow-700 text-sm mt-1">
                      Add some questions to your questionnaire to see the full interview experience.
                    </p>
                  </div>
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
      {/* Preview Banner */}
      <div className="bg-blue-600 text-white py-2">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-2 text-sm">
            <Eye className="h-4 w-4" />
            <span>Preview Mode - This is how participants will see your questionnaire</span>
          </div>
        </div>
      </div>

      <InterviewInterface questionnaire={questionnaire} isPreview={true} />
    </div>
  )
}
