import { Link } from "@tanstack/react-router";
import { ArrowUpRight, AudioLines } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
export function BrandHeader({ admin = false }: { admin?: boolean }) {
  return (
    <header className="brand-header">
      <Link to="/" className="flow-brand">
        <span className="brand-mark">
          <AudioLines size={25} />
        </span>
        <span>
          Flow<span className="text-primary">Talk</span>
        </span>
        <span className="brand-label">RECEPÇÃO VIRTUAL</span>
      </Link>
      <div className="header-right">
        {!admin && (
          <Button variant="ghost" asChild className="admin-link">
            <Link to="/dashboard">
              Área administrativa <ArrowUpRight />
            </Link>
          </Button>
        )}
        <ThemeToggle />
        <div className="ts-brand">
          <span className="t-logo">
            T<span>· · ·</span>
          </span>
          <span>T-Systems</span>
        </div>
      </div>
    </header>
  );
}
