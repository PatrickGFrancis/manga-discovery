"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThumbsUp, ThumbsDown, Loader2, Sparkles } from "lucide-react";
import { MangaRecommendations } from "@/components/manga-recommendations";

interface MangaPage {
  imageUrl: string;
  mangaId: string;
  mangaTitle: string;
  chapterId: string;
  chapterNumber: string;
  pageNumber: number;
  author?: string;
  genres?: string[];
}

interface Vote {
  mangaId: string;
  mangaTitle: string;
  vote: "interested" | "not-interested";
  genres?: string[];
  author?: string;
}

export function MangaDiscovery() {
  const [currentPage, setCurrentPage] = useState<MangaPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [contentRatings, setContentRatings] = useState<string[]>(["safe", "suggestive"]);
  const [showFilters, setShowFilters] = useState(false);

  const resetVotes = () => {
    setVotes([]);
    localStorage.removeItem("manga-votes");
    setShowRecommendations(false);
  };

  useEffect(() => {
    // Load votes from localStorage
    const savedVotes = localStorage.getItem("manga-votes");
    if (savedVotes) {
      setVotes(JSON.parse(savedVotes));
    }
    // Load filter preferences
    const savedRatings = localStorage.getItem("content-ratings");
    if (savedRatings) {
      setContentRatings(JSON.parse(savedRatings));
    }
    // Load first page
    fetchRandomPage();
  }, []);

  const fetchRandomPage = async () => {
    setLoading(true);
    setImageLoading(true);
    try {
      const ratingParams = contentRatings
        .map((r) => `rating=${encodeURIComponent(r)}`)
        .join("&");
      const response = await fetch(`/api/manga/random-page?${ratingParams}`);
      const data = await response.json();
      setCurrentPage(data);
    } catch (error) {
      console.error("[v0] Error fetching random page:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (voteType: "interested" | "not-interested") => {
    if (!currentPage) return;

    const newVote: Vote = {
      mangaId: currentPage.mangaId,
      mangaTitle: currentPage.mangaTitle,
      vote: voteType,
      genres: currentPage.genres,
      author: currentPage.author,
    };

    const updatedVotes = [...votes, newVote];
    setVotes(updatedVotes);
    localStorage.setItem("manga-votes", JSON.stringify(updatedVotes));

    // Fetch next page
    await fetchRandomPage();
  };

  const interestedCount = votes.filter((v) => v.vote === "interested").length;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold mb-3 text-balance">
          Discover Your Next Manga
        </h1>
        <p className="text-muted-foreground text-lg text-balance">
          Vote on random pages to build your taste profile
        </p>
      </div>

      {/* Stats Bar */}
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="w-4 h-4" />
          <span>{votes.length} pages rated</span>
        </div>
        <div className="flex gap-2">
          {votes.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetVotes}
            >
              Reset
            </Button>
          )}
          {interestedCount >= 3 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowRecommendations(!showRecommendations)}
            >
              {showRecommendations ? "Back to Discovery" : "View Recommendations"}
            </Button>
          )}
        </div>
      </div>

      {/* Filter Controls */}
      <Card className="p-4 mb-6 bg-muted/50">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center justify-between w-full font-semibold"
        >
          <span>Content Filters</span>
          <span>{showFilters ? "▼" : "▶"}</span>
        </button>

        {showFilters && (
          <div className="mt-4 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contentRatings.includes("safe")}
                onChange={(e) => {
                  const newRatings = e.target.checked
                    ? [...contentRatings, "safe"]
                    : contentRatings.filter((r) => r !== "safe");
                  setContentRatings(newRatings);
                  localStorage.setItem("content-ratings", JSON.stringify(newRatings));
                }}
              />
              <span>Safe Content</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contentRatings.includes("suggestive")}
                onChange={(e) => {
                  const newRatings = e.target.checked
                    ? [...contentRatings, "suggestive"]
                    : contentRatings.filter((r) => r !== "suggestive");
                  setContentRatings(newRatings);
                  localStorage.setItem("content-ratings", JSON.stringify(newRatings));
                }}
              />
              <span>Suggestive Content</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contentRatings.includes("erotica")}
                onChange={(e) => {
                  const newRatings = e.target.checked
                    ? [...contentRatings, "erotica"]
                    : contentRatings.filter((r) => r !== "erotica");
                  setContentRatings(newRatings);
                  localStorage.setItem("content-ratings", JSON.stringify(newRatings));
                }}
              />
              <span>Mature Content</span>
            </label>
          </div>
        )}
      </Card>

      {showRecommendations ? (
        <MangaRecommendations votes={votes} />
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Manga Page Display */}
          <Card className="p-6 flex flex-col items-center justify-center min-h-[600px] bg-card">
            {loading ? (
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading random page...</p>
              </div>
            ) : currentPage ? (
              <div className="w-full flex flex-col items-center gap-4">
                <div className="relative w-full max-w-md aspect-[3/4] bg-muted rounded-lg overflow-hidden">
                  {imageLoading && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  )}
                  <img
                    src={currentPage.imageUrl || "/placeholder.svg"}
                    alt={`${currentPage.mangaTitle} - Page ${currentPage.pageNumber}`}
                    className="w-full h-full object-contain"
                    onLoad={() => setImageLoading(false)}
                    onError={() => {
                      console.log(
                        "[v0] Image failed to load, fetching new page..."
                      );
                      fetchRandomPage();
                    }}
                  />
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">
                    Page {currentPage.pageNumber}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">No page loaded</p>
            )}
          </Card>

          {/* Info & Voting Panel */}
          <div className="flex flex-col gap-6">
            <Card className="p-6 flex-1">
              <h2 className="text-2xl font-bold mb-2 text-balance">
                {currentPage?.mangaTitle || "Loading..."}
              </h2>
              {currentPage?.author && (
                <p className="text-muted-foreground mb-4">
                  by {currentPage.author}
                </p>
              )}
              {currentPage?.genres && currentPage.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {currentPage.genres.slice(0, 5).map((genre) => (
                    <span
                      key={genre}
                      className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Does this page interest you?
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    size="lg"
                    variant="default"
                    onClick={() => handleVote("interested")}
                    disabled={loading || !currentPage}
                    className="gap-2"
                  >
                    <ThumbsUp className="w-5 h-5" />
                    Interested
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => handleVote("not-interested")}
                    disabled={loading || !currentPage}
                    className="gap-2"
                  >
                    <ThumbsDown className="w-5 h-5" />
                    Not for me
                  </Button>
                </div>
              </div>
            </Card>

            {/* How it works */}
            <Card className="p-6 bg-muted/50">
              <h3 className="font-semibold mb-3">How it works</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2">
                  <span className="text-primary">1.</span>
                  <span>View a random page from a random manga</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">2.</span>
                  <span>Vote based on your immediate reaction</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">3.</span>
                  <span>Build your taste profile over time</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary">4.</span>
                  <span>Get personalized recommendations</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}