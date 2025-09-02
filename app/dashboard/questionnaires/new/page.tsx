"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Brain, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function NewQuestionnairePage() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    const supabase = createClient()

    try {
      console.log("[v0] Starting questionnaire creation...")

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      console.log("[v0] User data:", user)
      console.log("[v0] User error:", userError)

      if (userError || !user) {
        console.log("[v0] Authentication failed")
        throw new Error("Not authenticated. Please log in first.")
      }

      console.log("[v0] Checking/creating researcher record...")

      // First, try to get existing researcher record
      const { data: existingResearcher } = await supabase.from("researchers").select("id").eq("id", user.id).single()

      // If no researcher record exists, create one
      if (!existingResearcher) {
        console.log("[v0] Creating researcher record...")
        const { error: researcherError } = await supabase.from("researchers").insert({
          id: user.id,
          name: user.user_metadata?.name || user.email?.split("@")[0] || "Researcher",
          organization: user.user_metadata?.organization || null,
        })

        if (researcherError) {
          console.log("[v0] Researcher creation error:", researcherError)
          throw new Error("Failed to create researcher profile. Please try again.")
        }
        console.log("[v0] Researcher record created successfully")
      } else {
        console.log("[v0] Researcher record already exists")
      }

      console.log("[v0] Creating questionnaire with data:", { researcher_id: user.id, title, description })

      // Create questionnaire
      const { data, error } = await supabase
        .from("questionnaires")
        .insert({
          researcher_id: user.id,
          title,
          description,
          is_active: false, // Start as inactive until questions are added
        })
        .select()
        .single()

      console.log("[v0] Insert result:", { data, error })

      if (error) {
        console.log("[v0] Database error:", error.message)
        if (error.message.includes("foreign key constraint")) {
          throw new Error("There was an issue with your account setup. Please try logging out and back in.")
        }
        throw error
      }

      console.log("[v0] Questionnaire created successfully, redirecting...")
      router.push(`/dashboard/questionnaires/${data.id}`)
    } catch (error: unknown) {
      console.log("[v0] Caught error:", error)
      if (error instanceof Error) {
        if (error.message.includes('relation "questionnaires" does not exist')) {
          setError("Database tables not found. Please run the database setup scripts first.")
        } else if (error.message.includes("permission denied")) {
          setError("Permission denied. Please check your authentication status.")
        } else {
          setError(error.message)
        }
      } else {
        setError("An unexpected error occurred")
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-600" />
            <h1 className="text-xl font-bold text-gray-900">Create New Questionnaire</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Questionnaire Details</CardTitle>
              <CardDescription>
                Provide basic information about your research questionnaire. You'll be able to add questions after
                creating it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit}>
                <div className="flex flex-col gap-6">
                  <div className="grid gap-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      type="text"
                      placeholder="e.g., Customer Satisfaction Survey"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Describe the purpose and goals of this research..."
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? "Creating..." : "Create Questionnaire"}
                    </Button>
                    <Button type="button" variant="outline" asChild>
                      <Link href="/dashboard">Cancel</Link>
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
