import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Activity, TrendingUp, Calendar, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import FaucetBanner from "@/components/FaucetBanner";
import { getIrysUploader, uploadToIrys } from "@/config/irys";

interface HealthEntry {
  id: string;
  metric: string;
  value: number;
  date: string;
  txId?: string;
}

export default function Tracker() {
  const { address, isConnected } = useAccount();
  const { toast } = useToast();
  const [metric, setMetric] = useState("");
  const [value, setValue] = useState("");
  const [entries, setEntries] = useState<HealthEntry[]>(() => {
    const saved = localStorage.getItem(`health-nexus-tracker-${address}`);
    return saved ? JSON.parse(saved) : [];
  });
  const [logging, setLogging] = useState(false);

  // Load entries from localStorage when address changes
  useEffect(() => {
    if (address) {
      const saved = localStorage.getItem(`health-nexus-tracker-${address}`);
      if (saved) {
        setEntries(JSON.parse(saved));
      }
    }
  }, [address]);

  // Save entries to localStorage whenever they change
  useEffect(() => {
    if (address && entries.length > 0) {
      localStorage.setItem(`health-nexus-tracker-${address}`, JSON.stringify(entries));
    }
  }, [entries, address]);

  const handleLogEntry = async () => {
    if (!metric || !value) {
      toast({
        title: "Missing Information",
        description: "Please select a metric and enter a value.",
        variant: "destructive",
      });
      return;
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      toast({
        title: "Invalid Value",
        description: "Please enter a valid number.",
        variant: "destructive",
      });
      return;
    }

    const newEntry: HealthEntry = {
      id: Date.now().toString(),
      metric,
      value: numValue,
      date: new Date().toLocaleString(),
    };

    // If wallet is connected, upload to Irys
    if (isConnected) {
      setLogging(true);
      try {
        const uploader = await getIrysUploader();

        const tags = [
          { name: "App-Name", value: "Health-Nexus" },
          { name: "Data-Type", value: "Health-Tracker" },
          { name: "Metric", value: metric },
          { name: "Owner", value: address || "" },
          { name: "Timestamp", value: new Date().toISOString() },
        ];

        const result = await uploadToIrys(uploader, newEntry, tags);
        newEntry.txId = result.id;

        toast({
          title: "Entry Logged Successfully",
          description: "Your health data has been stored on Irys blockchain.",
        });
      } catch (error: any) {
        console.error("Logging error:", error);
        const errorMessage = error?.message || "Failed to log entry on blockchain.";
        toast({
          title: "Blockchain Logging Failed",
          description: errorMessage.includes("balance") 
            ? "Insufficient Irys balance. Get testnet tokens at https://irys.xyz/faucet"
            : "Entry saved locally, but blockchain upload failed.",
          variant: "destructive",
        });
      } finally {
        setLogging(false);
      }
    } else {
      toast({
        title: "Entry Logged",
        description: "Entry saved locally. Connect wallet to store on blockchain.",
      });
    }

    setEntries([newEntry, ...entries]);
    setValue("");
  };

  const getMetricUnit = (metric: string) => {
    switch (metric) {
      case "weight":
        return "kg";
      case "steps":
        return "steps";
      case "sleep":
        return "hrs";
      default:
        return "";
    }
  };

  const getMetricIcon = (metric: string) => {
    return <Activity className="w-5 h-5 text-teal-600" />;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {isConnected && <FaucetBanner />}
        
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            Health Tracker
          </h1>
          <p className="text-lg text-gray-600">
            Log your daily wellness metrics and track your health journey
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Log Entry Form */}
          <div className="lg:col-span-1">
            <Card className="rounded-2xl shadow-sm border-2 border-gray-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-teal-600" />
                  Log Your Wellness
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="metric">Metric</Label>
                  <Select value={metric} onValueChange={setMetric}>
                    <SelectTrigger id="metric" className="mt-1">
                      <SelectValue placeholder="Select metric" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weight">Weight (kg)</SelectItem>
                      <SelectItem value="steps">Steps</SelectItem>
                      <SelectItem value="sleep">Sleep (hrs)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="value">Value</Label>
                  <Input
                    id="value"
                    type="number"
                    placeholder="Enter value"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="mt-1"
                    step="0.1"
                  />
                </div>

                <Button
                  onClick={handleLogEntry}
                  disabled={logging || !metric || !value}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
                >
                  {logging ? "Logging..." : "Log Entry"}
                </Button>

                {isConnected ? (
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-start gap-2 text-xs text-gray-500">
                      <Shield className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                      <p>
                        Entries are stored on Irys blockchain for permanent, verifiable records
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-start gap-2 text-xs text-amber-600">
                      <Shield className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <p>
                        Connect wallet to store entries on blockchain
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Entries */}
          <div className="lg:col-span-2">
            <Card className="rounded-2xl shadow-sm border-2 border-gray-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-600" />
                  Recent Entries
                </CardTitle>
              </CardHeader>
              <CardContent>
                {entries.length === 0 ? (
                  <div className="text-center py-12">
                    <Activity className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No entries logged yet</p>
                    <p className="text-sm text-gray-400 mt-2">
                      Start tracking your health metrics today
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-teal-200 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                            {getMetricIcon(entry.metric)}
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900 capitalize">
                              {entry.metric}
                            </h4>
                            <p className="text-sm text-gray-500">{entry.date}</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-2xl font-bold text-teal-600">
                            {entry.value}
                          </div>
                          <div className="text-xs text-gray-500">
                            {getMetricUnit(entry.metric)}
                          </div>
                          {entry.txId && (
                            <div className="text-xs text-teal-600 mt-1 flex items-center gap-1">
                              <Shield className="w-3 h-3" />
                              On-chain
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
