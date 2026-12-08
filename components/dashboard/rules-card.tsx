import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";

import { CATEGORY_ICONS } from "@/components/playbook/category-icon";
import { RuleDialog } from "@/components/playbook/rule-dialog";
import { RuleItem } from "@/components/playbook/rule-item";
import { Button } from "@/components/ui/button";
import type { Rule } from "@/lib/playbook/data";
import { RULE_CATEGORY_LABELS } from "@/lib/validation/rules";

// The dashboard's Rules section: the trader's Psychology and Technicals rules from
// the Playbook (same table, same actions), so they are in view before every session.

const SECTIONS = [
  {
    category: "psychology",
    hint: "Your mindset rules, e.g. “No revenge trades after a loss”.",
  },
  {
    category: "technical",
    hint: "Your setup rules, e.g. “Only take FBOs at a higher-timeframe level”.",
  },
] as const;

export function RulesCard({ rules }: { rules: Rule[] }) {
  return (
    <section aria-labelledby="rules-title">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="rules-title" className="font-semibold">
          Rules
        </h2>
        <Link
          href="/app/playbook"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Playbook <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {SECTIONS.map(({ category, hint }) => {
          const list = rules.filter((r) => r.category === category);
          const Icon = CATEGORY_ICONS[category];
          const label = RULE_CATEGORY_LABELS[category];
          const titleId = `rules-${category}-title`;
          return (
            <section
              key={category}
              aria-labelledby={titleId}
              className="flex min-w-0 flex-col rounded-2xl surface card-glow"
            >
              <div className="flex items-center gap-3 border-b px-4 py-3.5 sm:px-5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 id={titleId} className="font-semibold">
                    {label}
                  </h3>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {list.length} rule{list.length === 1 ? "" : "s"}
                  </p>
                </div>
                <RuleDialog
                  defaultValues={{ title: "", description: "", category }}
                  trigger={
                    <Button variant="outline" size="sm" className="h-8">
                      <Plus data-icon="inline-start" /> Add
                      <span className="sr-only"> a {label.toLowerCase()} rule</span>
                    </Button>
                  }
                />
              </div>
              {list.length ? (
                <ol className="divide-y">
                  {list.map((r, i) => (
                    <RuleItem key={r.id} rule={r} index={i} total={list.length} reorder={false} />
                  ))}
                </ol>
              ) : (
                <p className="flex-1 px-5 py-8 text-center text-sm text-muted-foreground">{hint}</p>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
