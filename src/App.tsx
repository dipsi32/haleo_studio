import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AccessGate from "@/components/auth/AccessGate";
import AdminRoute from "@/components/auth/AdminRoute";
import EnvRibbon from "@/components/EnvRibbon";
import Index from "./pages/Index.tsx";
import IndexClassic from "./pages/IndexClassic.tsx";

import NotFound from "./pages/NotFound.tsx";
import Brief from "./pages/Brief.tsx";
import BriefResult from "./pages/BriefResult.tsx";
import Audit from "./pages/Audit.tsx";
import Contractors from "./pages/Contractors.tsx";
import ContractorProfile from "./pages/ContractorProfile.tsx";
import Login from "./pages/Login.tsx";
import Shortlist from "./pages/Shortlist.tsx";
import Find from "./pages/Find";
import HouseHistory from "./pages/HouseHistory";
import HouseHistorySample from "./pages/HouseHistorySample";
import SampleBriefing from "./pages/SampleBriefing";
import House from "./pages/House";
import QuakeReady from "./pages/QuakeReady";
import PermitCheck from "./pages/PermitCheck";
import PermitWatch from "./pages/PermitWatch";
import ShareIn from "./pages/ShareIn";
import ResetPassword from "./pages/ResetPassword.tsx";
import Waitlist from "./pages/Waitlist.tsx";
import Roast from "./pages/Roast.tsx";
import ADU from "./pages/ADU.tsx";
import OAuthConsent from "./pages/OAuthConsent.tsx";

import Account from "./pages/Account.tsx";
import Admin from "./pages/Admin.tsx";
import AdminPilot from "./pages/AdminPilot.tsx";
import AdminReachOut from "./pages/AdminReachOut.tsx";
import AdminFeedback from "./pages/AdminFeedback.tsx";
import ProposalIntelligencePage from "./pages/ProposalIntelligencePage.tsx";
import ProposalsCompare from "./pages/ProposalsCompare.tsx";
import ContractorSubmit from "./pages/ContractorSubmit.tsx";
import ProLanding from "./pages/pro/ProLanding.tsx";
import ProLogin from "./pages/pro/ProLogin.tsx";
import ProOnboarding from "./pages/pro/ProOnboarding.tsx";
import ProInbox from "./pages/pro/ProInbox.tsx";
import ProStudio from "./pages/pro/ProStudio.tsx";
import ProLinks from "./pages/pro/ProLinks.tsx";
import ProVisibility from "./pages/pro/ProVisibility";
import Invite from "./pages/Invite.tsx";
import Demo from "./pages/Demo.tsx";
import InviteSend from "./pages/InviteSend.tsx";
import PublicContractorProfile from "./pages/pro/PublicContractorProfile.tsx";
import ClaimProfile from "./pages/pro/ClaimProfile.tsx";
import ContractorRoute from "./components/auth/ContractorRoute.tsx";
import HomeownerNotificationToaster from "./components/HomeownerNotificationToaster.tsx";
import ContractorNotificationToaster from "./components/ContractorNotificationToaster.tsx";
import AnalyticsTracker from "./components/AnalyticsTracker.tsx";
import ErrorBoundary from "./components/ErrorBoundary.tsx";
import BrandTheme from "./components/BrandTheme.tsx";
import DemoBanner from "./components/DemoBanner.tsx";
import InviteSendRoute from "./components/auth/InviteSendRoute.tsx";
import FrontDoor from "./pages/FrontDoor.tsx";
import HouseCertificate from "./pages/HouseCertificate.tsx";
import Block from "./pages/Block.tsx";
import Realtor from "./pages/Realtor.tsx";
import GiftHome from "./pages/GiftHome.tsx";
import CityNext from "./pages/CityNext.tsx";

const queryClient = new QueryClient();

// Pages that require login + an active pilot/paid pass (or admin).
const Gated = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute>
    <AccessGate>{children}</AccessGate>
  </ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <EnvRibbon />
      <BrowserRouter>
        <AuthProvider>
          <AnalyticsTracker />
          <BrandTheme />
          <DemoBanner />
          <HomeownerNotificationToaster />
          <ContractorNotificationToaster />
          <ErrorBoundary>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Index />} />
            {/* Previous homepage, kept for comparison */}
            <Route path="/home-classic" element={<IndexClassic />} />

            <Route path="/roast" element={<Roast />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/waitlist" element={<Waitlist />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/adu" element={<Gated><ADU /></Gated>} />


            {/* Authenticated, but no pilot pass needed */}
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <Account />
                </ProtectedRoute>
              }
            />

            {/* Admin only */}
            <Route
              path="/admin/pilot"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminPilot />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reach-out"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminReachOut />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/feedback"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminFeedback />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <Admin />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />

            {/* Brief is open to everyone — sign-up is offered at the match step */}
            <Route path="/shortlist" element={<Shortlist />} />
            {/* Find the three who fit: the project path from the homepage (docs/find-flow.md) */}
            <Route path="/find" element={<Find />} />
            {/* Free lookup: every permit on file for a San Jose home */}
            <Route path="/house" element={<House />} />
            {/* House Wrapped's share link: the lookup, then the story plays */}
            {/* The quake check a neighbor was sent: their address, then their house's quake card */}
            <Route path="/quake-ready" element={<QuakeReady />} />
            <Route path="/permit-check" element={<PermitCheck />} />
            {/* Around the Block: what's being built near you, free, from the city's permits */}
            <Route path="/block" element={<Block />} />
            {/* Realtors give clients their home's history; the client opens /gift/:token */}
            <Route path="/realtor" element={<Realtor />} />
            <Route path="/gift/:token" element={<GiftHome />} />
            <Route path="/wrapped" element={<Navigate to="/house?wrap=1&ref=wrapped" replace />} />
            {/* A house's birth certificate: printable, frameable */}
            {/* The home's full history, unlocked: one PDF (Homeowner Permit Unlock) */}
            <Route path="/house/history" element={<HouseHistory />} />
            <Route path="/house/history/sample" element={<HouseHistorySample />} />
            <Route path="/sample-briefing" element={<SampleBriefing />} />
            <Route path="/house/certificate" element={<HouseCertificate />} />
            {/* The links in a permit email: confirm or stop "Keep me posted" (docs/permit-watch.md) */}
            <Route path="/watch" element={<PermitWatch />} />
            {/* Outside San José: vote for the next city */}
            <Route path="/next" element={<CityNext />} />
            {/* The phone's share sheet lands here (public/manifest.webmanifest share_target) */}
            <Route path="/share" element={<ShareIn />} />
            <Route path="/brief" element={<Brief />} />
            <Route path="/brief/result" element={<BriefResult />} />
            {/* Matches are public records: anyone can see them. Sign-in comes when they ask contractors (in-page). */}
            <Route path="/contractors" element={<Contractors />} />
            <Route path="/contractors/:id" element={<ContractorProfile />} />
            <Route path="/audit" element={<Navigate to="/proposal" replace />} />
            <Route path="/proposal" element={<ProposalIntelligencePage />} />
            <Route path="/proposal/:reportId" element={<ProposalIntelligencePage />} />
            <Route
              path="/account/proposals/compare"
              element={
                <ProtectedRoute>
                  <ProposalsCompare />
                </ProtectedRoute>
              }
            />
            <Route path="/contractor/submit/:outreachSendId" element={<ContractorSubmit />} />

            {/* Contractor-owned brief links: the homeowner already chose this
                contractor, so these routes honor that choice. */}
            <Route path="/i/:token" element={<Invite />} />
            {/* A contractor's permanent front door, for their website and Google profile. */}
            <Route path="/c/:slug" element={<FrontDoor />} />
            {/* Contractor demo: their real record, a sample client. Nothing saved. */}
            <Route path="/demo" element={<Demo />} />
            <Route path="/demo/:slug" element={<Demo />} />
            <Route path="/demo/:slug/:view" element={<Demo />} />
            <Route
              path="/i/:token/send"
              element={
                <InviteSendRoute>
                  <InviteSend />
                </InviteSendRoute>
              }
            />

            {/* Pro Workspace (contractor-side) */}
            <Route path="/pro" element={<ProLanding />} />
            <Route path="/pro/login" element={<ProLogin />} />
            {/* Public profile + claim flow — no auth required */}
            <Route path="/pro/:slug" element={<PublicContractorProfile />} />
            <Route path="/pro/:slug/claim" element={<ClaimProfile />} />
            <Route
              path="/pro/onboarding"
              element={
                <ProtectedRoute>
                  <ProOnboarding />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pro/profile"
              element={
                <ContractorRoute>
                  <ProStudio />
                </ContractorRoute>
              }
            />
            <Route
              path="/pro/inbox"
              element={
                <ContractorRoute>
                  <ProInbox />
                </ContractorRoute>
              }
            />
            <Route
              path="/pro/links"
              element={
                <ContractorRoute>
                  <ProLinks />
                </ContractorRoute>
              }
            />


            <Route
              path="/pro/visibility"
              element={
                <ContractorRoute>
                  <ProVisibility />
                </ContractorRoute>
              }
            />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            {/* A contractor's friendly link: haleo.studio/us-creative-builders.
                Last before the catch-all, so every page above wins; names that
                match a page are reserved (src/lib/frontDoor.ts). */}
            <Route path="/:handle" element={<FrontDoor />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </ErrorBoundary>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
