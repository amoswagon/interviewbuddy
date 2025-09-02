-- Create researchers table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.researchers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  organization TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create questionnaires table
CREATE TABLE IF NOT EXISTS public.questionnaires (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  researcher_id UUID NOT NULL REFERENCES public.researchers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create questions table
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id UUID NOT NULL REFERENCES public.questionnaires(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'open_ended', -- open_ended, multiple_choice, rating, yes_no
  options JSONB, -- for multiple choice questions
  order_index INTEGER NOT NULL,
  is_required BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create interviews table
CREATE TABLE IF NOT EXISTS public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id UUID NOT NULL REFERENCES public.questionnaires(id) ON DELETE CASCADE,
  participant_name TEXT,
  participant_email TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, in_progress, completed, abandoned
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  transcript JSONB, -- stores the full conversation
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create responses table
CREATE TABLE IF NOT EXISTS public.responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  response_text TEXT NOT NULL,
  follow_up_questions JSONB, -- AI-generated follow-ups
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.researchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for researchers
CREATE POLICY "researchers_select_own" ON public.researchers FOR SELECT USING (auth.uid() = id);
CREATE POLICY "researchers_insert_own" ON public.researchers FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "researchers_update_own" ON public.researchers FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for questionnaires
CREATE POLICY "questionnaires_select_own" ON public.questionnaires FOR SELECT USING (auth.uid() = researcher_id);
CREATE POLICY "questionnaires_insert_own" ON public.questionnaires FOR INSERT WITH CHECK (auth.uid() = researcher_id);
CREATE POLICY "questionnaires_update_own" ON public.questionnaires FOR UPDATE USING (auth.uid() = researcher_id);
CREATE POLICY "questionnaires_delete_own" ON public.questionnaires FOR DELETE USING (auth.uid() = researcher_id);

-- RLS Policies for questions
CREATE POLICY "questions_select_own" ON public.questions FOR SELECT USING (
  auth.uid() IN (
    SELECT researcher_id FROM public.questionnaires WHERE id = questionnaire_id
  )
);
CREATE POLICY "questions_insert_own" ON public.questions FOR INSERT WITH CHECK (
  auth.uid() IN (
    SELECT researcher_id FROM public.questionnaires WHERE id = questionnaire_id
  )
);
CREATE POLICY "questions_update_own" ON public.questions FOR UPDATE USING (
  auth.uid() IN (
    SELECT researcher_id FROM public.questionnaires WHERE id = questionnaire_id
  )
);
CREATE POLICY "questions_delete_own" ON public.questions FOR DELETE USING (
  auth.uid() IN (
    SELECT researcher_id FROM public.questionnaires WHERE id = questionnaire_id
  )
);

-- RLS Policies for interviews (researchers can view their questionnaire interviews)
CREATE POLICY "interviews_select_own" ON public.interviews FOR SELECT USING (
  auth.uid() IN (
    SELECT researcher_id FROM public.questionnaires WHERE id = questionnaire_id
  )
);

-- Allow public access to interviews for participants (they need the interview link)
CREATE POLICY "interviews_public_access" ON public.interviews FOR SELECT USING (true);
CREATE POLICY "interviews_public_update" ON public.interviews FOR UPDATE USING (true);

-- RLS Policies for responses
CREATE POLICY "responses_select_own" ON public.responses FOR SELECT USING (
  auth.uid() IN (
    SELECT q.researcher_id 
    FROM public.questionnaires q
    JOIN public.interviews i ON i.questionnaire_id = q.id
    WHERE i.id = interview_id
  )
);

-- Allow public access to responses for participants
CREATE POLICY "responses_public_insert" ON public.responses FOR INSERT WITH CHECK (true);
CREATE POLICY "responses_public_select" ON public.responses FOR SELECT USING (true);
