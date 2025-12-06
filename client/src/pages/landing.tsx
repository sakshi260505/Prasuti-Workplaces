import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle2, ListTodo, Users, BarChart3, Zap, Calendar, MessageSquare, Target, ArrowRight, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";

function useReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    return mediaQuery.matches;
  });
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    const handleChange = (event: MediaQueryListEvent | MediaQueryList) => {
      setPrefersReducedMotion(event.matches);
    };
    
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);
  
  return prefersReducedMotion;
}

function FloatingCard({ children, className, delay = 0, reducedMotion = false }: { children: React.ReactNode; className?: string; delay?: number; reducedMotion?: boolean }) {
  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }
  
  return (
    <div 
      className={`animate-fade-in-up opacity-0 ${className}`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      {children}
    </div>
  );
}

function ParallaxSection({ children, speed = 0.5, reducedMotion = false }: { children: React.ReactNode; speed?: number; reducedMotion?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  const handleScroll = useCallback(() => {
    if (ref.current) {
      const scrolled = window.scrollY;
      setOffset(scrolled * speed);
    }
  }, [speed]);

  useEffect(() => {
    if (reducedMotion) return;

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll, reducedMotion]);

  return (
    <div ref={ref} style={reducedMotion ? undefined : { transform: `translateY(${offset}px)` }}>
      {children}
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description, delay, reducedMotion = false }: { icon: any; title: string; description: string; delay: number; reducedMotion?: boolean }) {
  return (
    <FloatingCard delay={delay} reducedMotion={reducedMotion}>
      <Card className={`p-6 space-y-4 glass-card border border-border/50 group ${reducedMotion ? '' : 'hover-lift'}`}>
        <div className={`h-12 w-12 rounded-xl bg-gradient-primary flex items-center justify-center ${reducedMotion ? '' : 'transition-transform group-hover:scale-110 duration-300'}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
      </Card>
    </FloatingCard>
  );
}

function StatCard({ value, label, delay, reducedMotion = false }: { value: string; label: string; delay: number; reducedMotion?: boolean }) {
  return (
    <FloatingCard delay={delay} className="text-center" reducedMotion={reducedMotion}>
      <div className="text-4xl font-bold text-gradient mb-2">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </FloatingCard>
  );
}

export default function Landing() {
  const [scrollY, setScrollY] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [reducedMotion]);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      {/* Header with glass effect */}
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className={`flex items-center gap-3 ${reducedMotion ? '' : 'animate-fade-in'}`}>
            <div className={`h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-bold text-lg shadow-lg ${reducedMotion ? '' : 'animate-pulse-glow'}`}>
              P
            </div>
            <span className="text-xl font-bold">Prasuti Workplaces</span>
          </div>
          <a href="/api/login" className={reducedMotion ? '' : 'animate-fade-in animation-delay-200'}>
            <Button className="gap-2 bg-gradient-primary hover:opacity-90 transition-opacity" data-testid="button-login">
              <Sparkles className="h-4 w-4" />
              Log In
            </Button>
          </a>
        </div>
      </header>

      <main className="flex-1 pt-20">
        {/* Hero Section with Parallax */}
        <section className="relative min-h-[90vh] flex items-center overflow-hidden">
          {/* Animated background */}
          <div className="absolute inset-0 bg-gradient-mesh" />
          <div 
            className="absolute inset-0 opacity-30"
            style={{ 
              backgroundImage: `radial-gradient(circle at ${50 + scrollY * 0.02}% ${50 - scrollY * 0.01}%, hsl(var(--primary) / 0.3) 0%, transparent 50%)`,
            }}
          />
          
          {/* Floating decorative elements */}
          <div className={`absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl ${reducedMotion ? '' : 'animate-float-slow'}`} />
          <div className={`absolute bottom-20 right-10 w-96 h-96 bg-gradient-end/10 rounded-full blur-3xl ${reducedMotion ? '' : 'animate-float-slow animation-delay-1000'}`} style={{ '--gradient-end': '330 80% 60%' } as any} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-teal/5 rounded-full blur-3xl" />
          
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              <FloatingCard delay={100} reducedMotion={reducedMotion}>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8">
                  <Sparkles className="h-4 w-4" />
                  The future of productivity is here
                </div>
              </FloatingCard>
              
              <FloatingCard delay={200} reducedMotion={reducedMotion}>
                <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
                  One app to{" "}
                  <span className="text-gradient">replace them all</span>
                </h1>
              </FloatingCard>
              
              <FloatingCard delay={300} reducedMotion={reducedMotion}>
                <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
                  All-in-one productivity platform with tasks, projects, goals, and collaboration.
                  Organize your work with multiple views, custom fields, and real-time updates.
                </p>
              </FloatingCard>
              
              <FloatingCard delay={400} reducedMotion={reducedMotion}>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <a href="/api/login">
                    <Button size="lg" className={`gap-2 bg-gradient-primary hover:opacity-90 transition-all text-lg px-8 py-6 shadow-xl ${reducedMotion ? '' : 'animate-pulse-glow'}`} data-testid="button-get-started">
                      Get Started Free
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </a>
                  <Button size="lg" variant="outline" className="gap-2 text-lg px-8 py-6 glass border-primary/30 hover:bg-primary/10" data-testid="button-learn-more">
                    Learn More
                  </Button>
                </div>
              </FloatingCard>
              
              {/* Floating preview cards */}
              <div className="relative mt-16 h-64">
                <ParallaxSection speed={-0.1} reducedMotion={reducedMotion}>
                  <div className={`absolute left-1/4 -translate-x-1/2 top-0 ${reducedMotion ? '' : 'animate-float'}`}>
                    <Card className="p-4 glass-card border-primary/20 shadow-xl rotate-[-8deg] w-48">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-green-500" />
                        <span className="text-xs font-medium">Design Review</span>
                      </div>
                      <div className="text-xs text-muted-foreground">Due tomorrow</div>
                    </Card>
                  </div>
                </ParallaxSection>
                
                <ParallaxSection speed={-0.15} reducedMotion={reducedMotion}>
                  <div className={`absolute right-1/4 translate-x-1/2 top-8 ${reducedMotion ? '' : 'animate-float animation-delay-500'}`}>
                    <Card className="p-4 glass-card border-primary/20 shadow-xl rotate-[6deg] w-52">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-primary" />
                        <span className="text-xs font-medium">Sprint Planning</span>
                      </div>
                      <div className="flex gap-1 mt-2">
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px]">JD</div>
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px]">AB</div>
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px]">+3</div>
                      </div>
                    </Card>
                  </div>
                </ParallaxSection>
                
                <ParallaxSection speed={-0.05} reducedMotion={reducedMotion}>
                  <div className={`absolute left-1/2 -translate-x-1/2 top-20 ${reducedMotion ? '' : 'animate-float animation-delay-300'}`}>
                    <Card className="p-4 glass-card border-primary/20 shadow-xl w-56">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium">Progress</span>
                        <span className="text-xs text-primary font-bold">78%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full w-[78%] bg-gradient-primary rounded-full" />
                      </div>
                    </Card>
                  </div>
                </ParallaxSection>
              </div>
            </div>
          </div>
          
          {/* Scroll indicator */}
          <div className={`absolute bottom-8 left-1/2 -translate-x-1/2 ${reducedMotion ? '' : 'animate-bounce-subtle'}`}>
            <div className="w-6 h-10 rounded-full border-2 border-muted-foreground/30 flex items-start justify-center p-2">
              <div className={`w-1.5 h-2.5 rounded-full bg-muted-foreground/50 ${reducedMotion ? '' : 'animate-fade-in'}`} />
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-radial" />
          <div className="container mx-auto px-4 relative z-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <StatCard value="10K+" label="Active Teams" delay={100} reducedMotion={reducedMotion} />
              <StatCard value="1M+" label="Tasks Completed" delay={200} reducedMotion={reducedMotion} />
              <StatCard value="99.9%" label="Uptime" delay={300} reducedMotion={reducedMotion} />
              <StatCard value="4.9" label="User Rating" delay={400} reducedMotion={reducedMotion} />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-24 relative">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <FloatingCard delay={100} reducedMotion={reducedMotion}>
                <h2 className="text-4xl font-bold mb-4">
                  Everything you need to{" "}
                  <span className="text-gradient">succeed</span>
                </h2>
              </FloatingCard>
              <FloatingCard delay={200} reducedMotion={reducedMotion}>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  Powerful features designed to help teams collaborate, organize, and achieve their goals faster than ever.
                </p>
              </FloatingCard>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <FeatureCard
                icon={ListTodo}
                title="Task Management"
                description="Create, organize, and track tasks with custom statuses, priorities, and due dates."
                delay={100}
                reducedMotion={reducedMotion}
              />
              <FeatureCard
                icon={BarChart3}
                title="Multiple Views"
                description="Switch between List, Board, and Calendar views to visualize your work."
                delay={200}
                reducedMotion={reducedMotion}
              />
              <FeatureCard
                icon={Users}
                title="Team Collaboration"
                description="Work together with real-time updates, comments, and task assignments."
                delay={300}
                reducedMotion={reducedMotion}
              />
              <FeatureCard
                icon={CheckCircle2}
                title="Custom Fields"
                description="Add custom fields to track any information specific to your workflow."
                delay={400}
                reducedMotion={reducedMotion}
              />
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
              <FeatureCard
                icon={Zap}
                title="Automations"
                description="Automate repetitive tasks and workflows to save time and reduce errors."
                delay={500}
                reducedMotion={reducedMotion}
              />
              <FeatureCard
                icon={Calendar}
                title="Time Tracking"
                description="Track time spent on tasks and projects with detailed reports."
                delay={600}
                reducedMotion={reducedMotion}
              />
              <FeatureCard
                icon={MessageSquare}
                title="Real-time Chat"
                description="Communicate instantly with your team through integrated messaging."
                delay={700}
                reducedMotion={reducedMotion}
              />
              <FeatureCard
                icon={Target}
                title="Goals & OKRs"
                description="Set and track team goals with measurable key results."
                delay={800}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-hero opacity-90" />
          <div className="absolute inset-0 bg-gradient-mesh opacity-50" />
          
          {/* Animated particles */}
          <div className={`absolute top-10 left-20 w-4 h-4 bg-white/20 rounded-full ${reducedMotion ? '' : 'animate-float'}`} />
          <div className={`absolute top-32 right-32 w-3 h-3 bg-white/15 rounded-full ${reducedMotion ? '' : 'animate-float animation-delay-300'}`} />
          <div className={`absolute bottom-20 left-1/4 w-5 h-5 bg-white/10 rounded-full ${reducedMotion ? '' : 'animate-float animation-delay-500'}`} />
          <div className={`absolute bottom-32 right-20 w-4 h-4 bg-white/20 rounded-full ${reducedMotion ? '' : 'animate-float animation-delay-700'}`} />
          
          <div className="container mx-auto px-4 text-center relative z-10">
            <FloatingCard delay={100} reducedMotion={reducedMotion}>
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white">
                Ready to transform your workflow?
              </h2>
            </FloatingCard>
            <FloatingCard delay={200} reducedMotion={reducedMotion}>
              <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto">
                Join thousands of teams already using Prasuti Workplaces to manage their work efficiently.
              </p>
            </FloatingCard>
            <FloatingCard delay={300} reducedMotion={reducedMotion}>
              <a href="/api/login">
                <Button size="lg" className="gap-2 bg-white text-primary hover:bg-white/90 text-lg px-10 py-6 shadow-2xl" data-testid="button-start-free">
                  <Sparkles className="h-5 w-5" />
                  Start for Free
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </a>
            </FloatingCard>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-12 bg-card">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center text-white font-bold">
                P
              </div>
              <span className="font-semibold">Prasuti Workplaces</span>
            </div>
            <p className="text-sm text-muted-foreground">
              &copy; 2024 Prasuti Workplaces. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
