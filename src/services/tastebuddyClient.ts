/**
 * TastePass — TasteBuddy chat client.
 * Calls the serverless /api/tastebuddy endpoint (Gemini server-side, or the
 * rule-based demo fallback when no API key is configured). The client never
 * holds an AI key.
 */
import type { ShoppingDNA, TasteBuddyResponse } from '../types/tastepass';
import type { MatchAssessment } from '../types/tastepass';
import type { Product } from '../types/tastepass';

export interface TasteBuddyChatMessage {
  role: 'user' | 'assistant';
  content: string;
  proposedPreference?: TasteBuddyResponse['proposedPreference'];
  buddyState?: TasteBuddyResponse['buddyState'];
}

export async function askTasteBuddy(input: {
  message: string;
  userId: string;
  shoppingDNA: ShoppingDNA | null;
  currentProduct?: Product | null;
  currentAssessment?: MatchAssessment | null;
  marketplace?: string | null;
}): Promise<TasteBuddyResponse> {
  const body = {
    message: input.message,
    userId: input.userId,
    shoppingDNA: input.shoppingDNA,
    currentProduct: input.currentProduct
      ? {
          id: input.currentProduct.id,
          title: input.currentProduct.title,
          brand: input.currentProduct.brand,
          price: input.currentProduct.price,
          style: input.currentProduct.style,
          colour: input.currentProduct.colour,
          weight_grams: input.currentProduct.weight_grams,
          material: input.currentProduct.material,
          durability_rating: input.currentProduct.durability_rating,
          capacity_liters: input.currentProduct.capacity_liters,
          features: input.currentProduct.features,
          unknownAttributes: input.currentAssessment?.unknownAttributes ?? [],
          matchScore: input.currentAssessment?.score,
          matchedReasons: input.currentAssessment?.matchedReasons ?? [],
          mismatches: input.currentAssessment?.mismatches ?? [],
        }
      : null,
    marketplace: input.marketplace ?? null,
  };

  const res = await fetch('/api/tastebuddy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`TasteBuddy request failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as TasteBuddyResponse;
}
