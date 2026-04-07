/**
 * Advanced Skill Matching Algorithm
 * Supports both local fuzzy matching and AI-powered semantic matching
 */

interface MatchedProfile {
  uid: string;
  displayName: string;
  photoURL: string | undefined;
  occupation: string | undefined;
  matchScore: number;
  matchReasons: string[];
  complementarityScore?: number;
  bidirectionalMatch?: boolean;
}

// Fuzzy matching: Levenshtein distance for typo tolerance
function calculateStringDistance(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 0;
  if (s1.length === 0) return s2.length;
  if (s2.length === 0) return s1.length;

  const matrix: number[][] = Array(s2.length + 1)
    .fill(null)
    .map(() => Array(s1.length + 1).fill(0));

  for (let i = 0; i <= s1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= s2.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= s2.length; j++) {
    for (let i = 1; i <= s1.length; i++) {
      const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      );
    }
  }

  return matrix[s2.length][s1.length];
}

// Fuzzy match with threshold (0-1, higher = stricter)
export function isFuzzyMatch(
  str1: string,
  str2: string,
  threshold: number = 0.8
): boolean {
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return true;

  const distance = calculateStringDistance(str1, str2);
  const similarity = 1 - distance / maxLen;

  return similarity >= threshold;
}

// Get similarity score (0-1)
export function getStringSimilarity(str1: string, str2: string): number {
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return 1;

  const distance = calculateStringDistance(str1, str2);
  return Math.max(0, 1 - distance / maxLen);
}

const OPENAI_EMBEDDING_MODEL = "text-embedding-3-small";

type Embedding = number[];

function averageEmbedding(embeddings: Embedding[]): Embedding {
  const length = embeddings[0]?.length || 0;
  if (length === 0) return [];

  const accumulator = Array(length).fill(0);
  embeddings.forEach((embedding) => {
    for (let i = 0; i < length; i++) {
      accumulator[i] += embedding[i];
    }
  });

  return accumulator.map((value) => value / embeddings.length);
}

function cosineSimilarity(a: Embedding, b: Embedding): number {
  const dotProduct = a.reduce((sum, value, index) => sum + value * (b[index] || 0), 0);
  const normA = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  const normB = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0));

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

async function getOpenAIEmbeddings(inputs: string[], apiKey: string): Promise<Embedding[]> {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: OPENAI_EMBEDDING_MODEL,
      input: inputs,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || "Failed to retrieve embeddings from OpenAI.");
  }

  return data.data.map((item: any) => item.embedding as Embedding);
}

// Enhanced matching with weighted scoring
export function findEnhancedMatches(
  currentUserProfile: any,
  allProfiles: any[]
): MatchedProfile[] {
  if (!currentUserProfile || !currentUserProfile.skills || !currentUserProfile.seeking) {
    return [];
  }

  const currentUserSkills = currentUserProfile.skills || [];
  const currentUserSeeking = currentUserProfile.seeking || [];

  const otherProfiles = allProfiles.filter(
    (p) => p.uid !== currentUserProfile.uid
  );

  const matches = otherProfiles
    .map((profile) => {
      let matchScore = 0;
      const matchReasons: string[] = [];
      let complementarityScore = 0;

      const profileSkills = profile.skills || [];
      const profileSeeking = profile.seeking || [];

      // 1. SKILL MATCH ANALYSIS (40% weight)
      // How many skills they have that you want to learn
      const skillMatches: Array<{ skill: string; similarity: number }> = [];

      for (const skill of currentUserSeeking) {
        for (const pSkill of profileSkills) {
          const similarity = getStringSimilarity(skill, pSkill);
          if (similarity > 0.75) {
            // Fuzzy threshold
            skillMatches.push({ skill: pSkill, similarity });
            break;
          }
        }
      }

      if (skillMatches.length > 0) {
        const avgSimilarity =
          skillMatches.reduce((s, m) => s + m.similarity, 0) /
          skillMatches.length;
        matchScore += avgSimilarity * 2; // Weight: 2 points max
        matchReasons.push(
          `Can teach you: ${skillMatches.map((m) => m.skill).join(", ")}`
        );
      }

      // 2. REVERSE MATCH ANALYSIS (40% weight)
      // How many things they want to learn that you can teach
      const reverseMatches: Array<{ skill: string; similarity: number }> = [];

      for (const skill of profileSeeking) {
        for (const uSkill of currentUserSkills) {
          const similarity = getStringSimilarity(skill, uSkill);
          if (similarity > 0.75) {
            reverseMatches.push({ skill: uSkill, similarity });
            break;
          }
        }
      }

      if (reverseMatches.length > 0) {
        const avgSimilarity =
          reverseMatches.reduce((s, m) => s + m.similarity, 0) /
          reverseMatches.length;
        matchScore += avgSimilarity * 2;
        matchReasons.push(
          `Wants to learn: ${reverseMatches.map((m) => m.skill).join(", ")}`
        );
      }

      // 3. BIDIRECTIONAL MATCH BONUS (20% weight)
      // Mutual interest = stronger match
      const bidirectionalMatches = skillMatches.filter((sm) =>
        reverseMatches.some(
          (rm) =>
            getStringSimilarity(sm.skill, rm.skill) > 0.75
        )
      );

      const bidirectionalMatch = bidirectionalMatches.length > 0;
      if (bidirectionalMatch) {
        matchScore += 1; // Bonus point for mutual interest
        complementarityScore = 1.2; // Boost the overall score
      }

      // Return only if there's some match
      if (matchScore > 0) {
        return {
          uid: profile.uid,
          displayName: profile.displayName || profile.name || "Anonymous",
          photoURL: profile.photoURL || profile.avatar,
          occupation: profile.occupation || profile.role,
          matchScore: Math.min(matchScore, 5), // Cap at 5
          matchReasons,
          complementarityScore: complementarityScore || 1,
          bidirectionalMatch: bidirectionalMatch || false,
        } as MatchedProfile;
      }

      return null;
    })
    .filter((m): m is MatchedProfile => m !== null)
    .sort((a, b) => {
      // Sort by score, with bidirectional matches first
      const scoreA = a.matchScore * (a.complementarityScore || 1);
      const scoreB = b.matchScore * (b.complementarityScore || 1);
      return scoreB - scoreA;
    });

  return matches;
}

/**
 * AI Embedding-based matching (for future integration with OpenAI/Cohere)
 * Placeholder structure for when you add API keys
 */
export async function findEmbeddingMatches(
  currentUserProfile: any,
  allProfiles: any[],
  apiKey?: string
): Promise<MatchedProfile[]> {
  // If no API key, fall back to fuzzy matching
  if (!apiKey) {
    console.log(
      "No API key provided. Using fuzzy matching. Add an OpenAI key to enable semantic matching."
    );
    return findEnhancedMatches(currentUserProfile, allProfiles);
  }

  const currentUserTexts = [
    ...(currentUserProfile.skills || []),
    ...(currentUserProfile.seeking || []),
  ].filter(Boolean);

  if (currentUserTexts.length === 0) {
    return [];
  }

  const profileTexts = allProfiles.map((profile) =>
    [...(profile.skills || []), ...(profile.seeking || [])]
      .filter(Boolean)
      .join(" | ")
  );

  const profileValidTexts = profileTexts.map((text, index) => ({
    index,
    text,
  })).filter((item) => item.text.length > 0);

  const userEmbeddings = await getOpenAIEmbeddings(currentUserTexts, apiKey);
  const userEmbedding = averageEmbedding(userEmbeddings);

  if (profileValidTexts.length === 0) {
    return [];
  }

  const profileEmbeddings = await getOpenAIEmbeddings(
    profileValidTexts.map((item) => item.text),
    apiKey
  );

  const fallbackMatches = findEnhancedMatches(currentUserProfile, allProfiles);
  const fallbackMap = new Map(fallbackMatches.map((match) => [match.uid, match]));

  const matches = profileValidTexts
    .map((item, idx) => {
      const profile = allProfiles[item.index];
      const similarity = cosineSimilarity(userEmbedding, profileEmbeddings[idx]);
      const matchScore = Math.min(5, Math.max(0, similarity * 5));
      const fuzzyMatch = fallbackMap.get(profile.uid);
      const matchReasons = [
        `Semantic similarity: ${Math.round(similarity * 100)}%`,
        ...(fuzzyMatch ? fuzzyMatch.matchReasons : []),
      ];

      if (matchScore <= 0) {
        return null;
      }

      return {
        uid: profile.uid,
        displayName: profile.displayName || profile.name || "Anonymous",
        photoURL: profile.photoURL || profile.avatar,
        occupation: profile.occupation || profile.role,
        matchScore,
        matchReasons,
        complementarityScore: fuzzyMatch?.complementarityScore || 1,
        bidirectionalMatch: fuzzyMatch?.bidirectionalMatch || false,
      } as MatchedProfile;
    })
    .filter((m): m is MatchedProfile => m !== null)
    .sort((a, b) => {
      const scoreA = a.matchScore * (a.complementarityScore || 1);
      const scoreB = b.matchScore * (b.complementarityScore || 1);
      return scoreB - scoreA;
    });

  return matches;
}

/**
 * Get match explanation for UI display
 */
export function getMatchExplanation(match: MatchedProfile): string {
  const baseExplanation = match.matchReasons.join(" | ");
  if (match.bidirectionalMatch) {
    return `${baseExplanation} (Mutual fit!)`;
  }
  return baseExplanation;
}
