import { createClient } from "@/lib/supabase/server"
import { InterviewInterface } from "@/components/interview-interface"

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  // Get questionnaire with questions (no auth required for participants)
  const { data: questionnaire, error } = await supabase
    .from("questionnaires")
    .select(`
      *,
      questions:questions(*),
      researcher:researchers(name, organization)
    `)
    .eq("id", id)
    .eq("is_active", true)
    .single()

  if (error || !questionnaire) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Interview Not Found</h1>
          <p className="text-gray-600">This interview link is invalid or has been deactivated.</p>
        </div>
      </div>
    )
  }

  // Sort questions by order
  questionnaire.questions.sort((a, b) => a.order_index - b.order_index)

  return <InterviewInterface questionnaire={questionnaire} />
}
