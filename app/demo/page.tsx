import { Suspense } from "react";
import { MyBooksView } from "@/components/my-books/MyBooksView";

export const metadata = { title: "Rich's shelf · Greatreadz" };

// Rich's demo: the shelves, reached without an account
export default function DemoPage() {
  return (
    <Suspense>
      <MyBooksView />
    </Suspense>
  );
}
