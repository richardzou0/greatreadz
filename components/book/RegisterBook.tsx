"use client";

import { registerBook, type Book } from "@/lib/data";

/**
 * Makes a book found on Open Library known in the browser before anything on its page
 * (shelf button, log sheet, rating) looks it up. Renders nothing.
 */
export function RegisterBook({ book }: { book: Book }) {
  registerBook(book);
  return null;
}
