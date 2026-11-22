import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-[720px] px-3 pb-6 pt-32 sm:px-6">
      <div className="card-xl p-12 text-center">
        <h1 className="text-3xl font-semibold">404</h1>
        <p className="mt-3 text-muted">Page not found · صفحه پیدا نشد</p>
        <Link href="/" className="btn-primary mt-8">Home · خانه</Link>
      </div>
    </div>
  );
}
