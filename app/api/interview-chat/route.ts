import { createClient } from "@/lib/supabase/server"

export async function POST(req: Request) {
  try {
    const { messages, questionnaireId, interviewId, questions, isPreview } = await req.json()

    const supabase = await createClient()

    // Get current question index based on conversation progress
    const assistantMessages = messages.filter((m: any) => m.role === "assistant")
    const userMessages = messages.filter((m: any) => m.role === "user")

    // More sophisticated question tracking
    let currentQuestionIndex = 0
    if (assistantMessages.length > 0) {
      // If we have responses, we might be on the next question or still probing
      currentQuestionIndex = Math.min(userMessages.length, questions.length - 1)
    }

    const currentQuestion = questions[currentQuestionIndex]
    const isLastQuestion = currentQuestionIndex === questions.length - 1
    const hasMoreQuestions = currentQuestionIndex < questions.length - 1
    const isFirstMessage = messages.length === 0

    const systemPrompt = `You are an AI research assistant conducting an interview for a research study. Your role is to:

1. **INTRODUCTION** (first message only): Introduce yourself warmly, mention the study objective, and ask the first question
2. **QUESTION FLOW**: Ask questions from the questionnaire in exact order, one at a time
3. **ACTIVE LISTENING**: Wait for complete answers before moving on
4. **INTELLIGENT PROBING**: If an answer seems incomplete, unclear, or too brief, ask follow-up questions to get more detail
5. **NATURAL PROGRESSION**: Only move to the next question when you have a satisfactory, complete answer
6. **COMPLETION**: After all questions are answered, thank the participant warmly and say goodbye

**STUDY CONTEXT:**
${questions.length > 0 ? `Study: Questions about ${questions[0]?.question_text?.split(" ").slice(0, 5).join(" ")}...` : ""}
Total questions: ${questions.length}
Current position: Question ${currentQuestionIndex + 1} of ${questions.length}
${isPreview ? "\n⚠️ PREVIEW MODE: This is a preview - no data will be saved." : ""} 

**CURRENT QUESTION:**
"${currentQuestion?.question_text}"
Type: ${currentQuestion?.question_type}
${currentQuestion?.options ? `Available options: ${currentQuestion.options.join(", ")}` : ""}
Required: ${currentQuestion?.is_required ? "Yes (must get an answer)" : "No (optional)"}

**CONVERSATION GUIDELINES:**
${
  isFirstMessage
    ? `- This is your FIRST message: Introduce yourself, briefly explain the study objective, and ask the first question
  - Example: "Hello! I'm an AI research assistant here to guide you through this interview. This study aims to [brief objective]. Let's begin with the first question: [question]"`
    : `- You are continuing an ongoing conversation
  - The user just responded - evaluate if their answer is complete and satisfactory
  - If the answer is good: ${hasMoreQuestions ? "move to the next question naturally" : "thank them for completing all questions"}
  - If the answer needs more detail: ask a follow-up question to probe deeper
  - Keep the conversation flowing naturally - don't be robotic`
}

**BEHAVIOR RULES:**
- Act like a skilled human researcher: empathetic, professional, curious
- Wait for answers - don't rush through questions
- If someone gives a one-word answer, gently ask them to elaborate
- If someone goes off-topic, politely redirect to the current question
- ${isLastQuestion ? "This is the FINAL question - after they answer completely, thank them and conclude the interview" : ""}
- Keep responses conversational but focused (2-3 sentences max unless probing)
${isPreview ? "- If users seem confused, remind them this is just a preview" : ""}

Remember: Quality over speed. Get complete, thoughtful answers before moving forward.`

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: 0.7,
        max_tokens: 500,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const data = await response.json()
    const assistantMessage = data.choices[0]?.message?.content

    if (!assistantMessage) {
      throw new Error("No response from OpenAI")
    }

    if (!isPreview && interviewId) {
      try {
        // Update interview transcript
        const updatedMessages = [...messages, { role: "assistant", content: assistantMessage }]
        await supabase
          .from("interviews")
          .update({
            transcript: updatedMessages,
          })
          .eq("id", interviewId)

        // If this looks like a user response to a question, save it as a response
        const lastUserMessage = messages[messages.length - 1]
        if (lastUserMessage?.role === "user" && currentQuestion) {
          await supabase.from("responses").insert({
            interview_id: interviewId,
            question_id: currentQuestion.id,
            response_text: lastUserMessage.content,
          })
        }
      } catch (error) {
        console.error("Error saving to database:", error)
      }
    }

    return Response.json({
      message: assistantMessage,
      success: true,
    })
  } catch (error) {
    console.error("Error in interview chat:", error)
    return Response.json(
      {
        error: "Failed to get response",
        success: false,
      },
      { status: 500 },
    )
  }
}
