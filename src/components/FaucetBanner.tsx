import { ExternalLink, Coins } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function FaucetBanner() {
  return (
    <Alert className="bg-teal-50 border-teal-200 mb-6">
      <Coins className="h-5 w-5 text-teal-600" />
      <AlertTitle className="text-teal-900 font-semibold">Need IRYS Testnet Tokens?</AlertTitle>
      <AlertDescription className="text-teal-800">
        <p className="mb-3">
          To upload files, log health data, or make donations, you need IRYS testnet tokens in your wallet.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            size="sm"
            className="border-teal-600 text-teal-700 hover:bg-teal-100"
            onClick={() => window.open("https://irys.xyz/faucet", "_blank")}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Get Free Testnet Tokens
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-teal-600 text-teal-700 hover:bg-teal-100"
            onClick={() => window.open("https://testnet-explorer.irys.xyz", "_blank")}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            View Explorer
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
