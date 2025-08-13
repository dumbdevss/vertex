
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApolloClient, InMemoryCache, ApolloProvider } from "@apollo/client";
import { CampProvider, CampModal } from "@campnetwork/origin/react";
import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider, createConfig } from "@privy-io/wagmi";
import { http } from "wagmi";
import { mainnet, base } from "wagmi/chains";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Editor } from "./pages/Editor";
import { ProjectEditor } from "./pages/ProjectEditor";
import { Earnings } from "./pages/earning";
import { Settings } from "./pages/Settings";
import { ExplorePage } from "./pages/explore";
import NotFound from "./pages/NotFound";

// Create a Wagmi config object
export const config = createConfig({
  chains: [mainnet, base],
  transports: {
    [mainnet.id]: http(),
    [base.id]: http(),
  },
});

// Create a Privy config object
const privyConfig = {
  embeddedWallets: {
    createOnLogin: "users-without-wallets",
    requireUserPasswordOnCreate: true,
    noPromptOnSignature: false,
  },
  loginMethods: ["wallet", "email", "sms"],
  appearance: {
    showWalletLoginFirst: true,
  },
};

const queryClient = new QueryClient();
const apollo = new ApolloClient({
  uri: import.meta.env.VITE_SUBGRAPH_URL,
  cache: new InMemoryCache(),
});

console.log(import.meta.env.VITE_ORIGIN_CLIENT_ID)

const App = () => (
  <PrivyProvider appId={import.meta.env.VITE_PRIVY_KEY} config={privyConfig as any}>
    <QueryClientProvider client={queryClient}>
      <WagmiProvider config={config}>
        <CampProvider clientId={import.meta.env.VITE_ORIGIN_CLIENT_ID}>
          <ApolloProvider client={apollo}>
            <TooltipProvider>
          <Toaster />
          <Sonner position="bottom-right" />
          <BrowserRouter>
            <Routes>
              <Route
                path="/"
                element={
                  <Layout title="Dashboard">
                    <Dashboard />
                  </Layout>
                }
              />
              <Route
                path="/editor"
                element={
                  <Layout isEditor>
                    <Editor />
                  </Layout>
                }
              />
              <Route
                path="/explore"
                element={<ExplorePage /> }
              />
              <Route
                path="/earnings"
                element={<Earnings />}
              />
              <Route
                path="/projects/new"
                element={<ProjectEditor />}
              />
              <Route
                path="/projects/edit/:projectId"
                element={<ProjectEditor />}
              />
              <Route
                path="/profile/:wallet"
                element={
                  <Layout title="Profile">
                    <div className="text-center py-16">
                      <h1 className="text-2xl font-bold mb-4">Creator Profile</h1>
                      <p className="text-muted-foreground">Creator portfolio view...</p>
                    </div>
                  </Layout>
                }
              />
              <Route
                path="/project/:id"
                element={
                  <Layout title="Published Project">
                    <div className="text-center py-16">
                      <h1 className="text-2xl font-bold mb-4">Published Project View</h1>
                      <p className="text-muted-foreground">Read-only canvas with tip/remix...</p>
                    </div>
                  </Layout>
                }
              />
              <Route
                path="/settings"
                element={<Settings />}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
            </TooltipProvider>
          </ApolloProvider>
        </CampProvider>
      </WagmiProvider>
    </QueryClientProvider>
  </PrivyProvider>
);

export default App;
