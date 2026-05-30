import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import WorkoutLibrary from "@/pages/workout-library";
import WorkoutBuilder from "@/pages/workout-builder";
import Runner from "@/pages/runner";
import Summary from "@/pages/summary";
import History from "@/pages/history";
import ProgramPage from "@/pages/program";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/workouts" component={WorkoutLibrary} />
        <Route path="/workouts/new" component={WorkoutBuilder} />
        <Route path="/workouts/:id/edit" component={WorkoutBuilder} />
        <Route path="/run" component={Runner} />
        <Route path="/summary/:id" component={Summary} />
        <Route path="/history" component={History} />
        <Route path="/program" component={ProgramPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
