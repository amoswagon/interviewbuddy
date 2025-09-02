"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Copy, Mail, Share2, Check, ExternalLink } from "lucide-react"

interface ShareInterviewDialogProps {
  questionnaireId: string
  questionnaireTitle: string
  isActive: boolean
}

export function ShareInterviewDialog({ questionnaireId, questionnaireTitle, isActive }: ShareInterviewDialogProps) {
  const [copied, setCopied] = useState(false)
  const [emailRecipients, setEmailRecipients] = useState("")
  const [emailMessage, setEmailMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const interviewUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/interview/${questionnaireId}`

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy:", err)
    }
  }

  const sendEmailInvitations = async () => {
    if (!emailRecipients.trim()) return

    setIsLoading(true)
    try {
      const emails = emailRecipients
        .split(",")
        .map((email) => email.trim())
        .filter((email) => email.includes("@"))

      // Here you would integrate with an email service
      // For now, we'll just simulate the API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      setEmailSent(true)
      setTimeout(() => setEmailSent(false), 3000)
    } catch (error) {
      console.error("Error sending emails:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const shareToSocial = (platform: string) => {
    const text = `Participate in research: ${questionnaireTitle}`
    const urls = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(interviewUrl)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(interviewUrl)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${interviewUrl}`)}`,
    }

    if (urls[platform as keyof typeof urls]) {
      window.open(urls[platform as keyof typeof urls], "_blank", "width=600,height=400")
    }
  }

  const generateQRCode = () => {
    // Using a simple QR code service - in production, you might want to use a more robust solution
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(interviewUrl)}`
  }

  if (!isActive) {
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" disabled>
            <Share2 className="h-4 w-4 mr-2" />
            Share Interview
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Interview Not Active</DialogTitle>
            <DialogDescription>
              This questionnaire must be activated before you can share it with participants.
            </DialogDescription>
          </DialogHeader>
          <div className="text-center py-4">
            <p className="text-sm text-gray-600">
              Please activate your questionnaire in the settings to enable sharing.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 className="h-4 w-4 mr-2" />
          Share Interview
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Share Interview Link</DialogTitle>
          <DialogDescription>Share this interview with participants to start collecting responses</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="link" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="link">Link</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="qr">QR Code</TabsTrigger>
            <TabsTrigger value="social">Social</TabsTrigger>
          </TabsList>

          <TabsContent value="link" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Interview Link</CardTitle>
                <CardDescription>Copy this link to share with participants</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input value={interviewUrl} readOnly className="font-mono text-sm" />
                  <Button onClick={() => copyToClipboard(interviewUrl)} variant="outline">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <a href={interviewUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Preview Interview
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Email Invitations</CardTitle>
                <CardDescription>Send interview invitations directly to participants</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="recipients">Email Recipients</Label>
                  <Textarea
                    id="recipients"
                    placeholder="participant1@email.com, participant2@email.com, ..."
                    value={emailRecipients}
                    onChange={(e) => setEmailRecipients(e.target.value)}
                    rows={3}
                  />
                  <p className="text-xs text-gray-500">Separate multiple email addresses with commas</p>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="message">Custom Message (Optional)</Label>
                  <Textarea
                    id="message"
                    placeholder="Add a personal message to your invitation..."
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Email Preview:</h4>
                  <div className="text-sm text-gray-700 space-y-2">
                    <p>
                      <strong>Subject:</strong> Invitation to participate in research: {questionnaireTitle}
                    </p>
                    <div className="border-l-2 border-gray-300 pl-3">
                      <p>Hello,</p>
                      {emailMessage && <p>{emailMessage}</p>}
                      <p>
                        You're invited to participate in a research interview: <strong>{questionnaireTitle}</strong>
                      </p>
                      <p>Click here to start: {interviewUrl}</p>
                      <p>The interview typically takes 10-15 minutes to complete.</p>
                      <p>Thank you for your participation!</p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={sendEmailInvitations}
                  disabled={!emailRecipients.trim() || isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    "Sending..."
                  ) : emailSent ? (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Invitations Sent!
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 mr-2" />
                      Send Invitations
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="qr" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">QR Code</CardTitle>
                <CardDescription>Let participants scan to access the interview on mobile devices</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="inline-block p-4 bg-white border rounded-lg">
                    <img
                      src={generateQRCode() || "/placeholder.svg"}
                      alt="QR Code for interview"
                      className="w-48 h-48"
                    />
                  </div>
                  <p className="text-sm text-gray-600 mt-2">Scan with any QR code reader</p>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const link = document.createElement("a")
                      link.href = generateQRCode()
                      link.download = `interview-qr-${questionnaireId}.png`
                      link.click()
                    }}
                    className="flex-1"
                  >
                    Download QR Code
                  </Button>
                  <Button variant="outline" onClick={() => copyToClipboard(interviewUrl)} className="flex-1">
                    {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                    Copy Link
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="social" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Social Media Sharing</CardTitle>
                <CardDescription>Share your interview on social platforms to reach more participants</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3">
                  <Button
                    variant="outline"
                    onClick={() => shareToSocial("twitter")}
                    className="flex items-center justify-start gap-3"
                  >
                    <div className="w-5 h-5 bg-blue-400 rounded"></div>
                    Share on Twitter
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => shareToSocial("linkedin")}
                    className="flex items-center justify-start gap-3"
                  >
                    <div className="w-5 h-5 bg-blue-600 rounded"></div>
                    Share on LinkedIn
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => shareToSocial("whatsapp")}
                    className="flex items-center justify-start gap-3"
                  >
                    <div className="w-5 h-5 bg-green-500 rounded"></div>
                    Share on WhatsApp
                  </Button>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">Sharing Tips:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Be clear about the research purpose and time commitment</li>
                    <li>• Mention any incentives or benefits for participants</li>
                    <li>• Include your credentials or organization for credibility</li>
                    <li>• Use relevant hashtags to reach your target audience</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
