import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, ListTodo, Users, BarChart3 } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold">
              P
            </div>
            <span className="text-xl font-bold">Prasuti Workplaces</span>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login">Log In</Button>
          </a>
        </div>
      </header>

      <main className="flex-1">
        <section className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-5xl font-bold mb-6">
            One app to replace them all
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            All-in-one productivity platform with tasks, projects, goals, and collaboration.
            Organize your work with multiple views, custom fields, and real-time updates.
          </p>
          <a href="/api/login">
            <Button size="lg" className="gap-2" data-testid="button-get-started">
              Get Started Free
            </Button>
          </a>
        </section>

        <section className="container mx-auto px-4 py-16">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 space-y-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <ListTodo className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Task Management</h3>
              <p className="text-sm text-muted-foreground">
                Create, organize, and track tasks with custom statuses, priorities, and due dates.
              </p>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Multiple Views</h3>
              <p className="text-sm text-muted-foreground">
                Switch between List, Board, and Calendar views to visualize your work.
              </p>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Collaboration</h3>
              <p className="text-sm text-muted-foreground">
                Work together with real-time updates, comments, and task assignments.
              </p>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">Custom Fields</h3>
              <p className="text-sm text-muted-foreground">
                Add custom fields to track any information specific to your workflow.
              </p>
            </Card>
          </div>
        </section>

        <section className="bg-muted/30 border-y border-border py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to get organized?</h2>
            <p className="text-muted-foreground mb-6">
              Join thousands of teams using our platform to manage their work
            </p>
            <a href="/api/login">
              <Button size="lg" data-testid="button-start-free">
                Start for Free
              </Button>
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2024 Prasuti Workplaces. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
