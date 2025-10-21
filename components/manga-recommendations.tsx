"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, ExternalLink } from "lucide-react"

interface Vote {
  mangaId: string
  mangaTitle: string
  vote: "interested" | "not-interested"
  genres?: string[]
  author?: string
}

interface Recommendation {
  id: string
  title: string
  coverUrl: string
  description: string
  genres: string[]
  author?: string
  rating?: number
}

interface MangaRecommendationsProps {
  votes: Vote[]
}

export function MangaRecommendations({ votes }: MangaRecommendationsProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRecommendations()
  }, [votes])

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      const interestedVotes = votes.filter((v) => v.vote === "interested")
      const response = await fetch("/api/manga/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ votes: interestedVotes }),
      })
      const data = await response.json()
      setRecommendations(data.recommendations || [])
    } catch (error) {
      console.error("[v0] Error fetching recommendations:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Finding manga you'll love...</p>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Recommended for You</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {recommendations.map((manga) => (
          <Card key={manga.id} className="overflow-hidden flex flex-col">
            <div className="aspect-[3/4] bg-muted relative overflow-hidden">
              <img
                src={manga.coverUrl || "/placeholder.svg"}
                alt={manga.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <h3 className="font-semibold text-lg mb-2 line-clamp-2 text-balance">{manga.title}</h3>
              {manga.author && <p className="text-sm text-muted-foreground mb-2">by {manga.author}</p>}
              <p className="text-sm text-muted-foreground mb-3 line-clamp-3 flex-1">{manga.description}</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {manga.genres.slice(0, 3).map((genre) => (
                  <span key={genre} className="px-2 py-1 bg-secondary text-secondary-foreground rounded text-xs">
                    {genre}
                  </span>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 bg-transparent"
                onClick={() => window.open(`https://mangadex.org/title/${manga.id}`, "_blank")}
              >
                View on MangaDex
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
