import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { QuestionnaireEditor } from "@/components/questionnaire-editor"

export default async function EditQuestionnairePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  // Get questionnaire with questions
  const { data: questionnaire, error: questionnaireError } = await supabase
    .from("questionnaires")
    .select(`
      *,
      questions:questions(*)
    `)
    .eq("id", id)
    .eq("researcher_id", data.user.id)
    .single()

  if (questionnaireError || !questionnaire) {
    redirect("/dashboard")
  }

  return <QuestionnaireEditor questionnaire={questionnaire} />
}
