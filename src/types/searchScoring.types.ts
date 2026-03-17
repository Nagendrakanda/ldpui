
export interface TokenMatchResult {
  exactMatches: number;
  partialMatches: number;
  totalQueryTokens: number;
  allTokensMatched: boolean;
}


export interface ScoredSearchResult {
  fields: {
    title?: string;
    name?: string;
  };
  score: number;
}



export enum ScoringTier {
  EXACT_MATCH = 100,
  PREFIX_MATCH = 95,
  WHOLE_WORD_MATCH = 90,
  MULTI_TOKEN_EXACT = 85,
  MIXED_TOKENS = 70,
  PARTIAL_MATCH = 65,
  NO_MATCH = 0,
}
