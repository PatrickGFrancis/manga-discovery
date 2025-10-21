import { type NextRequest, NextResponse } from "next/server"

const MANGADEX_API = "https://api.mangadex.org"

interface Vote {
  mangaId: string
  mangaTitle: string
  vote: "interested" | "not-interested"
  genres?: string[]
  author?: string
}

export async function POST(request: NextRequest) {
  try {
    const { votes } = await request.json()
    console.log("[recommendations] Received votes:", votes.length)

    if (!votes || votes.length === 0) {
      return NextResponse.json({ recommendations: [] })
    }

    // Extract genres and authors from interested votes
    const interestedVotes = votes.filter((v: Vote) => v.vote === "interested")
    console.log("[recommendations] Interested votes:", interestedVotes.length)

    const genreCount: Record<string, number> = {}
    const authors = new Set<string>()

    interestedVotes.forEach((vote: Vote) => {
      if (vote.genres) {
        vote.genres.forEach((genre) => {
          genreCount[genre] = (genreCount[genre] || 0) + 1
        })
      }
      if (vote.author) {
        authors.add(vote.author)
      }
    })

    // Get top genres
    const topGenres = Object.entries(genreCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([genre]) => genre)

    console.log("[recommendations] Top genres:", topGenres)

    // Fetch manga based on top genres - simpler approach
    const url = `${MANGADEX_API}/manga?limit=20&order[rating]=desc&contentRating[]=safe&contentRating[]=suggestive&includes[]=cover_art&includes[]=author`
    
    console.log("[recommendations] Fetching from:", url)

    const searchResponse = await fetch(url, {
      headers: { "User-Agent": "MangaDiscovery/1.0" }
    })
    const searchData = await searchResponse.json()

    console.log("[recommendations] Response result:", searchData.result)
    console.log("[recommendations] Data length:", searchData.data?.length)

    if (!searchData.data || searchData.data.length === 0) {
      console.log("[recommendations] No manga found")
      return NextResponse.json({ recommendations: [] })
    }

    // Filter out already voted manga
    const votedMangaIds = new Set(votes.map((v: Vote) => v.mangaId))
    const recommendations = searchData.data
      .filter((manga: any) => !votedMangaIds.has(manga.id))
      .slice(0, 9)
      .map((manga: any) => {
        const coverRelation = manga.relationships?.find((rel: any) => rel.type === "cover_art")
        const coverFileName = coverRelation?.attributes?.fileName
        const coverUrl = coverFileName
          ? `https://uploads.mangadex.org/covers/${manga.id}/${coverFileName}.256.jpg`
          : "/manga-cover.png"

        const authorRelation = manga.relationships?.find((rel: any) => rel.type === "author")
        const author = authorRelation?.attributes?.name

        const title = manga.attributes.title.en || Object.values(manga.attributes.title)[0] || "Unknown Title"
        const description =
          manga.attributes.description?.en || 
          Object.values(manga.attributes.description || {})[0] || 
          "No description available"

        const genres = manga.attributes.tags
          ?.filter((tag: any) => tag.attributes.group === "genre")
          .map((tag: any) => tag.attributes.name.en)
          .slice(0, 5) || []

        return {
          id: manga.id,
          title,
          coverUrl,
          description,
          genres,
          author,
        }
      })

    console.log("[recommendations] Final recommendations:", recommendations.length)
    return NextResponse.json({ recommendations })
  } catch (error) {
    console.error("[recommendations] Error:", error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}