import { TooltipProvider } from "@/components/ui/tooltip";
import { TierProvider } from "@/contexts/TierContext";
import SpinnerPage from "@/pages/SpinnerPage";
export default function App(){return <TierProvider><TooltipProvider><SpinnerPage /></TooltipProvider></TierProvider>}
