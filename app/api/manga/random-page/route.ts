import { NextResponse, type NextRequest } from "next/server"

const MANGADEX_API = "https://api.mangadex.org"

export async function GET(request: NextRequest) {
  try {
    // Get content ratings from query params
    const searchParams = request.nextUrl.searchParams
    const ratings = searchParams.getAll("rating") || ["safe", "suggestive"]
    
    console.log("[random-page] Starting with ratings:", ratings)

    // Retry loop - keep trying until we get valid pages
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        console.log(`[random-page] Attempt ${attempt + 1}/5`)

        // Build rating filters
        const ratingParams = ratings.map(r => `&contentRating[]=${encodeURIComponent(r)}`).join("")

        // Simple random manga fetch with rating filter
        console.log("[random-page] Fetching random manga...")
        const mangaResponse = await fetch(
          `${MANGADEX_API}/manga/random?${ratingParams}`,
          { headers: { "User-Agent": "MangaDiscovery/1.0" } }
        )

        if (!mangaResponse.ok) {
          console.log(`[random-page] Manga API failed: ${mangaResponse.status}`)
          continue
        }

        const mangaData = await mangaResponse.json()
        
        if (!mangaData.data) {
          console.log("[random-page] No manga data")
          continue
        }

        const manga = mangaData.data
        const mangaId = manga.id
        const mangaTitle = manga.attributes.title.en || Object.values(manga.attributes.title)[0] || "Unknown"

        // Get genres if available
        const genres = manga.attributes.tags
          ?.filter((tag: any) => tag.attributes.group === "genre")
          .map((tag: any) => tag.attributes.name.en)
          .slice(0, 3) || []

        // Get author if available
        const authorRelation = manga.relationships?.find((rel: any) => rel.type === "author")
        const author = authorRelation?.attributes?.name || "Unknown"

        // Fetch chapters
        console.log("[random-page] Fetching chapters for:", mangaId)
        const chaptersResponse = await fetch(
          `${MANGADEX_API}/manga/${mangaId}/feed?limit=50&translatedLanguage[]=en`,
          { headers: { "User-Agent": "MangaDiscovery/1.0" } }
        )

        if (!chaptersResponse.ok) {
          console.log(`[random-page] Chapters API failed: ${chaptersResponse.status}`)
          continue
        }

        const chaptersData = await chaptersResponse.json()

        if (!chaptersData.data || chaptersData.data.length === 0) {
          console.log("[random-page] No chapters found, skipping...")
          continue
        }

        // Filter for chapters with pages
        const validChapters = chaptersData.data.filter((ch: any) => ch.attributes.pages && ch.attributes.pages > 0)
        if (validChapters.length === 0) {
          console.log("[random-page] No chapters with pages, skipping...")
          continue
        }

        // Pick a random chapter
        const randomChapter = validChapters[Math.floor(Math.random() * validChapters.length)]
        const chapterId = randomChapter.id
        const chapterNumber = randomChapter.attributes.chapter || "1"

        // Fetch pages
        console.log("[random-page] Fetching pages for chapter:", chapterId)
        const pagesResponse = await fetch(`${MANGADEX_API}/at-home/server/${chapterId}`, {
          headers: { "User-Agent": "MangaDiscovery/1.0" }
        })

        if (!pagesResponse.ok) {
          console.log("[random-page] Pages API failed:", pagesResponse.status)
          continue
        }

        const pagesData = await pagesResponse.json()

        if (!pagesData.chapter?.data || pagesData.chapter.data.length === 0) {
          console.log("[random-page] No pages in chapter, skipping...")
          continue
        }

        // Pick random page
        const pages = pagesData.chapter.data
        const randomPageIndex = Math.floor(Math.random() * pages.length)
        const randomPage = pages[randomPageIndex]

        // Build image URL
        const baseUrl = pagesData.baseUrl
        const chapterHash = pagesData.chapter.hash
        const imageUrl = `${baseUrl}/data/${chapterHash}/${randomPage}`

        console.log("[random-page] Success!")

        return NextResponse.json({
          imageUrl,
          mangaId,
          mangaTitle,
          author,
          genres,
          chapterNumber,
        })
      } catch (error) {
        console.log(`[random-page] Error on attempt ${attempt + 1}:`, error)
        continue
      }
    }

    // If we got here, all attempts failed
    console.log("[random-page] All attempts failed")
    return NextResponse.json({ error: "Could not find a valid page after 5 attempts" }, { status: 500 })
  } catch (error) {
    console.error("[random-page] Error:", error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}