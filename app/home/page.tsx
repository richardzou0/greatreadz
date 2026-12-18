import { redirect } from "next/navigation";

// Home is the shelves now
export default function HomePage() {
  redirect("/my-books");
}
