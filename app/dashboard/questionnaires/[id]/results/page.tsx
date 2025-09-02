import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ReportDashboard } from "@/components/report-dashboard"

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  // Get questionnaire with all related data
  const { data: questionnaire, error: questionnaireError } = await supabase
    .from("questionnaires")
    .select(`
      *,
      questions:questions(*),
      interviews:interviews(
        *,
        responses:responses(*)
      )
    `)
    .eq("id", id)
    .eq("researcher_id", data.user.id)
    .single()

  if (questionnaireError || !questionnaire) {
    redirect("/dashboard")
  }

  // Sort questions by order
  questionnaire.questions.sort((a, b) => a.order_index - b.order_index)

  return <ReportDashboard questionnaire={questionnaire} />
}
