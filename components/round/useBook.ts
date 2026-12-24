"use client";

import useSWR from "swr";
import type { Book } from "@/lib/book-types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`Failed to load (${r.status})`);
  return (await r.json()) as Book;
};

/** Live order book, polled every 2s. Components sharing a roundId share one request. */
export function useBook(roundId: string, fallbackData?: Book) {
  return useSWR<Book>(`/api/rounds/${roundId}/book`, fetcher, {
    refreshInterval: 2000,
    fallbackData,
    revalidateOnFocus: true,
    keepPreviousData: true,
  });
}
