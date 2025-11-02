import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Upload, FileText, Download, Eye, Shield, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import FaucetBanner from "@/components/FaucetBanner";
import { getIrysUploader, uploadFileToIrys, IRYS_TESTNET_CONFIG } from "@/config/irys";
import { deductUploadFee } from "@/utils/profileWallet";

interface MedicalRecord {
  id: string;
  name: string;
  type: string;
  date: string;
  url: string;
  verified: boolean;
}

export default function Records() {
  const { address, isConnected } = useAccount();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [records, setRecords] = useState<MedicalRecord[]>(() => {
    const saved = localStorage.getItem(`health-nexus-records-${address}`);
    return saved ? JSON.parse(saved) : [];
  });
  const [recordName, setRecordName] = useState("");
  const [recordType, setRecordType] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Load records from localStorage when address changes
  useEffect(() => {
    if (address) {
      const saved = localStorage.getItem(`health-nexus-records-${address}`);
      if (saved) {
        setRecords(JSON.parse(saved));
      }
    }
  }, [address]);

  // Save records to localStorage whenever they change
  useEffect(() => {
    if (address && records.length > 0) {
      localStorage.setItem(`health-nexus-records-${address}`, JSON.stringify(records));
    }
  }, [records, address]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleFileUpload = async () => {
    if (!isConnected || !address) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to upload records.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedFile || !recordName || !recordType) {
      toast({
        title: "Missing Information",
        description: "Please provide record name, type, and select a file.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      // Check and deduct upload fee from profile wallet
      const feeResult = deductUploadFee(address);
      if (!feeResult.success) {
        throw new Error(feeResult.message);
      }

      const uploader = await getIrysUploader();

      const tags = [
        { name: "Content-Type", value: selectedFile.type },
        { name: "App-Name", value: "Health-Nexus" },
        { name: "Application-Type", value: "medical-record" },
        { name: "Record-Name", value: recordName },
        { name: "Record-Type", value: recordType },
        { name: "Hospital-Name", value: recordType },
        { name: "Patient-Name", value: recordName },
        { name: "Record-Date", value: new Date().toISOString().split('T')[0] },
        { name: "Document-Type", value: selectedFile.type },
        { name: "Uploader", value: address || "" },
        { name: "Owner", value: address || "" },
        { name: "Upload-Date", value: new Date().toISOString() },
      ];

      const result = await uploadFileToIrys(uploader, selectedFile, tags);

      const newRecord: MedicalRecord = {
        id: result.id,
        name: recordName,
        type: recordType,
        date: new Date().toLocaleDateString(),
        url: result.url,
        verified: true,
      };

      setRecords([newRecord, ...records]);
      setRecordName("");
      setRecordType("");
      setSelectedFile(null);
      // Reset file input
      const fileInput = document.getElementById("file") as HTMLInputElement;
      if (fileInput) fileInput.value = "";

      toast({
        title: "Upload Successful",
        description: "Your medical record has been securely stored on Irys blockchain. 0.01 IRYS fee deducted from profile wallet.",
      });
    } catch (error: any) {
      console.error("Upload error:", error);
      const errorMessage = error?.message || "Failed to upload record. Please try again.";
      toast({
        title: "Upload Failed",
        description: errorMessage.includes("profile wallet") 
          ? errorMessage
          : errorMessage.includes("balance") 
          ? "Insufficient balance. Please deposit IRYS to your profile wallet."
          : errorMessage,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {isConnected && <FaucetBanner />}
        
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            Medical Records
          </h1>
          <p className="text-lg text-gray-600">
            Securely store and manage your medical records on the Irys blockchain
          </p>
        </div>

        {!isConnected ? (
          <Card className="border-2 border-teal-200 rounded-2xl">
            <CardContent className="p-12 text-center">
              <Shield className="w-16 h-16 text-teal-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                Connect Your Wallet
              </h3>
              <p className="text-gray-600 mb-6">
                Please connect your wallet to access your medical records
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Upload Section */}
            <div className="lg:col-span-1">
              <Card className="rounded-2xl shadow-sm border-2 border-gray-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-teal-600" />
                    Upload Record
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="recordName">Record Name</Label>
                    <Input
                      id="recordName"
                      placeholder="e.g., Blood Test Results"
                      value={recordName}
                      onChange={(e) => setRecordName(e.target.value)}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recordType">Record Type</Label>
                    <Input
                      id="recordType"
                      placeholder="e.g., Lab Report, X-Ray"
                      value={recordType}
                      onChange={(e) => setRecordType(e.target.value)}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="file">Select File</Label>
                    <Input
                      id="file"
                      type="file"
                      onChange={handleFileSelect}
                      disabled={uploading}
                      className="mt-1"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    />
                  </div>

                  <Button
                    onClick={handleFileUpload}
                    disabled={uploading || !recordName || !recordType || !selectedFile}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-lg"
                  >
                    {uploading ? (
                      <>
                        <Upload className="w-4 h-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Record (0.01 IRYS)
                      </>
                    )}
                  </Button>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-start gap-2 text-xs text-gray-500">
                      <Shield className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                      <p>
                        Files are encrypted and stored permanently on Irys datachain
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Records List */}
            <div className="lg:col-span-2">
              <Card className="rounded-2xl shadow-sm border-2 border-gray-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-600" />
                    Your Records
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {records.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">No records uploaded yet</p>
                      <p className="text-sm text-gray-400 mt-2">
                        Upload your first medical record to get started
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {records.map((record) => (
                        <div
                          key={record.id}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-teal-200 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                              <FileText className="w-6 h-6 text-teal-600" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-gray-900">
                                  {record.name}
                                </h4>
                                {record.verified && (
                                  <CheckCircle className="w-4 h-4 text-teal-600" />
                                )}
                              </div>
                              <p className="text-sm text-gray-500">
                                {record.type} • {record.date}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-lg"
                              onClick={() => window.open(record.url, "_blank")}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-lg"
                              onClick={() => window.open(record.url, "_blank")}
                            >
                              <Download className="w-4 h-4 mr-1" />
                              Download
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
