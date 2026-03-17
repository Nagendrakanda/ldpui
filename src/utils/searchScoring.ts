import {
  TokenMatchResult,
  ScoredSearchResult,
  ScoringTier,
} from "@/types/searchScoring.types";

export function tokenize(textToTokenize: string): string[] {
  return textToTokenize
    .toLowerCase()
    .split(/[\s\-.,!?;:'"()[\]{}]+/)
    .filter((token) => token.length > 0);
}

function calculateTokenOverlap(
  queryTokens: string[],
  textTokens: string[],
): TokenMatchResult {
  let countExactMatches = 0;
  let countPartialMatches = 0;

  queryTokens.forEach((currentQueryToken) => {
    const hasExactMatch = textTokens.includes(currentQueryToken);

    if (hasExactMatch) {
      countExactMatches++;
    } else {
      const hasPartialMatch = textTokens.some((currentTextToken) => {
        return (
          currentTextToken.startsWith(currentQueryToken) ||
          currentQueryToken.startsWith(currentTextToken)
        );
      });

      if (hasPartialMatch) {
        countPartialMatches++;
      }
    }
  });

  const totalMatchedTokens = countExactMatches + countPartialMatches;
  const allQueryTokensWereMatched =
    totalMatchedTokens === queryTokens.length && queryTokens.length > 0;

  return {
    exactMatches: countExactMatches,
    partialMatches: countPartialMatches,
    totalQueryTokens: queryTokens.length,
    allTokensMatched: allQueryTokensWereMatched,
  };
}

export function calculateRelevanceScore(
  searchableText: string,
  searchQuery: string,
): number {
  const cleanedText = searchableText.toLowerCase().trim();
  const cleanedQuery = searchQuery.toLowerCase().trim();
  

  // Return NO_MATCH if query is empty after trimming
  if (!cleanedQuery) {
    return ScoringTier.NO_MATCH;
  }

  if (cleanedText === cleanedQuery) {
    return ScoringTier.EXACT_MATCH;
  }

  if (cleanedText.startsWith(cleanedQuery)) {
    return ScoringTier.PREFIX_MATCH;
  }

  const queryWithWordBoundaries = new RegExp(
    String.raw`\b${escapeRegexSpecialChars(cleanedQuery)}\b`,
  );
  if (queryWithWordBoundaries.test(cleanedText)) {
    return ScoringTier.WHOLE_WORD_MATCH;
  }

  const queryTokens = tokenize(searchQuery);
  const textTokens = tokenize(searchableText);

  const tokenAnalysis = calculateTokenOverlap(queryTokens, textTokens);

  if (tokenAnalysis.exactMatches === tokenAnalysis.totalQueryTokens) {
    // Cap score at MULTI_TOKEN_EXACT (85) for multi-token exact matches
    return ScoringTier.MULTI_TOKEN_EXACT;
  }

  if (tokenAnalysis.allTokensMatched) {
    const weightedMatchCount =
      tokenAnalysis.exactMatches * 2 + tokenAnalysis.partialMatches;
    const maxWeightedMatches = tokenAnalysis.totalQueryTokens * 2;
    const matchQualityRatio = weightedMatchCount / maxWeightedMatches;

    const scoreBasedOnQuality =
      ScoringTier.MIXED_TOKENS + matchQualityRatio * 15;
    return Math.round(scoreBasedOnQuality);
  }

  if (tokenAnalysis.exactMatches > 0 || tokenAnalysis.partialMatches > 0) {
    const weightedMatchCount =
      tokenAnalysis.exactMatches * 2 + tokenAnalysis.partialMatches;
    const maxWeightedMatches = tokenAnalysis.totalQueryTokens * 2;
    const matchQualityRatio = weightedMatchCount / maxWeightedMatches;

    const scoreBasedOnPartialMatch = matchQualityRatio * 65;
    return Math.round(scoreBasedOnPartialMatch);
  }

  return ScoringTier.NO_MATCH;
}

function escapeRegexSpecialChars(stringToEscape: string): string {
  return stringToEscape.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

export function sortByRelevance(
  results: Array<{ fields: { title?: string; name?: string } }>,
  searchQuery: string,
): ScoredSearchResult[] {
  return results
    .map((searchResult) => {
      const resultTitle = (
        searchResult.fields?.title ||
        searchResult.fields?.name ||
        ""
      ).trim();

      const relevanceScore = calculateRelevanceScore(resultTitle, searchQuery);

      return {
        ...searchResult,
        score: relevanceScore,
      };
    })
    .sort((resultA, resultB) => {
      return resultB.score - resultA.score;
    });
}
