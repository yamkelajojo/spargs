<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Builder;

/**
 * Ranked catalogue search.
 *
 * Matching: every word of the query must appear somewhere a shopper would
 * expect it (name, description, tags or category name) — so "coconut milk"
 * never returns coconut oil.
 *
 * Ranking (highest first): exact name > name starts with the phrase > name
 * contains the phrase > each word in the name > word in tags > word in the
 * description. Ties keep the curated sort_order, then id.
 *
 * Everything stays in SQL (portable lower() + LIKE) so pagination counts stay
 * correct and no whole catalogue is loaded into memory.
 */
class ProductSearchService
{
    /** Extra words beyond this are ignored rather than growing the SQL. */
    private const MAX_TOKENS = 5;

    public function apply(Builder $query, string $search): Builder
    {
        $phrase = $this->normalize($search);
        if ($phrase === '') {
            return $query;
        }

        $tokens = array_slice(array_values(array_unique(explode(' ', $phrase))), 0, self::MAX_TOKENS);

        // Every word must match at least one field.
        foreach ($tokens as $token) {
            $like = "%{$token}%";
            $query->where(function (Builder $match) use ($like) {
                $match->whereRaw('lower(name) LIKE ?', [$like])
                    ->orWhereRaw('lower(description) LIKE ?', [$like])
                    ->orWhereRaw('lower(tags) LIKE ?', [$like])
                    ->orWhereHas('category', fn (Builder $category) => $category->whereRaw('lower(name) LIKE ?', [$like]));
            });
        }

        $score = [];
        $bindings = [];

        $score[] = 'CASE WHEN lower(name) = ? THEN 200 ELSE 0 END';
        $bindings[] = $phrase;
        $score[] = 'CASE WHEN lower(name) LIKE ? THEN 100 ELSE 0 END';
        $bindings[] = "{$phrase}%";
        $score[] = 'CASE WHEN lower(name) LIKE ? THEN 60 ELSE 0 END';
        $bindings[] = "%{$phrase}%";

        foreach ($tokens as $token) {
            $like = "%{$token}%";
            $score[] = 'CASE WHEN lower(name) LIKE ? THEN 25 ELSE 0 END';
            $bindings[] = $like;
            $score[] = 'CASE WHEN lower(tags) LIKE ? THEN 10 ELSE 0 END';
            $bindings[] = $like;
            $score[] = 'CASE WHEN lower(description) LIKE ? THEN 4 ELSE 0 END';
            $bindings[] = $like;
        }

        return $query
            ->orderByRaw('('.implode(' + ', $score).') DESC', $bindings)
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    /**
     * Lowercase, collapse whitespace and drop LIKE metacharacters: a shopper
     * typing "%" should not turn the search into a wildcard.
     */
    private function normalize(string $value): string
    {
        $value = str_replace(['%', '_', '\\'], ' ', mb_strtolower($value));

        return trim(preg_replace('/\s+/', ' ', $value) ?? '');
    }
}
