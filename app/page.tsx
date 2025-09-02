import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Brain, Users, BarChart3, MessageSquare } from "lucide-react"
import Link from "next/link"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">AI Research Assistant</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" asChild>
              <Link href="/auth/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/auth/sign-up">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-5xl font-bold text-gray-900 mb-6 text-balance">
            Revolutionize Your Research with AI-Powered Interviews
          </h2>
          <p className="text-xl text-gray-600 mb-8 text-pretty">
            Create questionnaires, conduct intelligent AI interviews, and generate comprehensive reports with
            visualizations—all in one powerful platform.
          </p>
          <Button size="lg" className="text-lg px-8 py-3" asChild>
            <Link href="/auth/sign-up">Start Your Research Journey</Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="text-center">
            <CardHeader>
              <MessageSquare className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <CardTitle>Smart Questionnaires</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Create dynamic questionnaires with various question types and intelligent flow control.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Brain className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <CardTitle>AI Interviews</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                AI conducts natural conversations, asks follow-ups, and adapts to participant responses.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Users className="h-12 w-12 text-purple-600 mx-auto mb-4" />
              <CardTitle>Easy Sharing</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>Share interview links with participants for seamless data collection.</CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <BarChart3 className="h-12 w-12 text-orange-600 mx-auto mb-4" />
              <CardTitle>Rich Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Generate detailed reports with visualizations and insights from collected data.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-3xl font-bold mb-4">Ready to Transform Your Research?</h3>
          <p className="text-xl mb-8 text-blue-100">
            Join researchers worldwide who are already using AI to enhance their data collection.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/auth/sign-up">Create Your Account</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8">
        <div className="container mx-auto px-4 text-center">
          <p>&copy; 2024 AI Research Assistant. Empowering researchers with intelligent tools.</p>
        </div>
      </footer>
    </div>
  )
}
