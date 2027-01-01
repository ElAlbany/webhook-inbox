import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  description: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: StatCardProps) {
  return (
    <div className="border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>

        <Icon size={19} className="text-accent" />
      </div>

      <p className="mt-4 text-3xl font-semibold tracking-tight">
        {value.toLocaleString()}
      </p>

      <p className="mt-2 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}
