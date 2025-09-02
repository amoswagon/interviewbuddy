import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"

export async function POST(req: Request) {
  try {
    const { questionnaire, interviews } = await req.json()

    // Prepare data for analysis
    const analysisData = {
      title: questionnaire.title,
      totalQuestions: questionnaire.questions.length,
      totalInterviews: interviews.length,
      questions: questionnaire.questions.map((q: any) => ({
        text: q.question_text,
        type: q.question_type,
        responses: interviews.flatMap((i: any) =>
          i.responses.filter((r: any) => r.question_id === q.id).map((r: any) => r.response_text),
        ),
      })),
    }

    const { text } = await generateText({
      model: openai("gpt-4o"),
      system: `You are a research analyst specializing in qualitative and quantitative data analysis. 
      Analyze the provided interview data and generate comprehensive insights.

      Focus on:
      1. Key themes and patterns across responses
      2. Notable trends or surprising findings
      3. Demographic or behavioral insights
      4. Recommendations based on the data
      5. Areas that might need further investigation

      Keep your analysis professional, objective, and actionable. Use bullet points and clear sections.`,
      prompt: `Please analyze this research data and provide insights:

Research Study: ${analysisData.title}
Total Participants: ${analysisData.totalInterviews}
Total Questions: ${analysisData.totalQuestions}

Questions and Responses:
${analysisData.questions
  .map(
    (q: any, index: number) => `
Question ${index + 1} (${q.type}): ${q.text}
Responses (${q.responses.length}):
${q.responses
  .slice(0, 10)
  .map((r: string, i: number) => `${i + 1}. ${r}`)
  .join("\n")}
${q.responses.length > 10 ? `... and ${q.responses.length - 10} more responses` : ""}
`,
  )
  .join("\n")}

Please provide a comprehensive analysis with key insights, patterns, and recommendations.`,
    })

    return Response.json({ insights: text })
  } catch (error) {
    console.error("Error generating insights:", error)
    return new Response("Error generating insights", { status: 500 })
  }
}
