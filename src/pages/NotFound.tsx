import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="container flex flex-1 flex-col justify-center py-20">
        <div className="tibeb-thin w-24" aria-hidden="true" />
        <h1 className="mt-6 font-heading text-[5rem] font-extrabold leading-none tracking-tight font-condensed md:text-[8rem]">
          404
        </h1>
        <p className="mt-4 max-w-md text-lg text-muted-foreground">
          There's no page at <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">{location.pathname}</code>. The
          link may be old, or the post may have been deleted.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/explore">Browse posts</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Go to the home page</Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
